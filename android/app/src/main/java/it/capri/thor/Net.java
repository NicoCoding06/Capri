package it.capri.thor;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.HttpURLConnection;
import java.net.NetworkInterface;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Rete: l'app parla solo con Capri sulla rete di casa (indirizzi privati IPv4). */
final class Net {
    static final int DISCOVERY_PORT = 47199;
    static final int DEFAULT_PORT = 8081;

    private Net() {}

    /** 10.x, 172.16-31.x, 192.168.x (e 169.254.x link-local). Niente nomi: solo numeri, così non si può finire su internet. */
    static boolean isPrivate(String host) {
        if (host == null) return false;
        Matcher m = Pattern.compile("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$").matcher(host);
        if (!m.matches()) return false;
        int a = Integer.parseInt(m.group(1)), b = Integer.parseInt(m.group(2));
        for (int i = 1; i <= 4; i++) if (Integer.parseInt(m.group(i)) > 255) return false;
        return a == 10 || (a == 172 && b >= 16 && b <= 31) || (a == 192 && b == 168) || (a == 169 && b == 254);
    }

    /** «192.168.1.5», «192.168.1.5:8081», «http://192.168.1.5:8081/…» → «http://192.168.1.5:8081/» (null se non è un indirizzo di casa). */
    static String normalize(String in) {
        if (in == null) return null;
        String s = in.trim().replaceFirst("^(?i)https?://", "");
        int slash = s.indexOf('/');
        if (slash >= 0) s = s.substring(0, slash);
        String host = s;
        int port = DEFAULT_PORT;
        int colon = s.lastIndexOf(':');
        if (colon > 0) {
            host = s.substring(0, colon);
            try { port = Integer.parseInt(s.substring(colon + 1)); } catch (NumberFormatException e) { return null; }
        }
        if (!isPrivate(host) || port < 1 || port > 65535) return null;
        return "http://" + host + ":" + port + "/";
    }

    static String hostOf(String base) {
        try { return new URL(base).getHost(); } catch (Exception e) { return null; }
    }

    /** È davvero Capri Server? (config.js del server locale contiene «local:true») */
    static boolean isCapri(String base) {
        if (base == null || !isPrivate(hostOf(base))) return false;
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(base + "config.js").openConnection();
            c.setConnectTimeout(2500);
            c.setReadTimeout(2500);
            c.setInstanceFollowRedirects(false);
            if (c.getResponseCode() != 200) return false;
            InputStream in = c.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[2048];
            int n;
            while ((n = in.read(buf)) > 0 && out.size() < 8192) out.write(buf, 0, n);
            return out.toString("UTF-8").contains("local:true");
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** Cerca il tablet: «CAPRI?» in broadcast sulla rete Wi-Fi, il server risponde con la sua porta. */
    static String discover() {
        DatagramSocket s = null;
        try {
            s = new DatagramSocket();
            s.setBroadcast(true);
            s.setSoTimeout(1200);
            byte[] q = "CAPRI?".getBytes(StandardCharsets.UTF_8);
            List<InetAddress> targets = new ArrayList<>();
            targets.add(InetAddress.getByName("255.255.255.255"));
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    if (ia.getAddress() instanceof Inet4Address && ia.getBroadcast() != null) targets.add(ia.getBroadcast());
                }
            }
            for (int round = 0; round < 3; round++) {
                for (InetAddress t : targets) {
                    try { s.send(new DatagramPacket(q, q.length, t, DISCOVERY_PORT)); } catch (Exception ignored) {}
                }
                long until = System.currentTimeMillis() + 1200;
                while (System.currentTimeMillis() < until) {
                    byte[] b = new byte[512];
                    DatagramPacket p = new DatagramPacket(b, b.length);
                    try { s.receive(p); } catch (Exception e) { break; }
                    String host = p.getAddress().getHostAddress();
                    String body = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8);
                    Matcher m = Pattern.compile("\"port\"\\s*:\\s*(\\d+)").matcher(body);
                    if (!body.contains("\"capri\"") || !m.find() || !isPrivate(host)) continue;
                    String base = "http://" + host + ":" + m.group(1) + "/";
                    if (isCapri(base)) return base;
                }
            }
        } catch (Exception ignored) {
        } finally {
            if (s != null) s.close();
        }
        return scan();
    }

    /**
     * Piano B: alcuni tablet a schermo spento ignorano i broadcast. Provo la porta di Capri su tutti gli indirizzi
     * della stessa rete (/24) del Thor, in parallelo, e tengo il primo che risponde come Capri.
     */
    static String scan() {
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    if (!(ia.getAddress() instanceof Inet4Address)) continue;
                    final String me = ia.getAddress().getHostAddress();
                    if (!isPrivate(me)) continue;
                    final String pre = me.substring(0, me.lastIndexOf('.') + 1);
                    java.util.concurrent.ExecutorService ex = java.util.concurrent.Executors.newFixedThreadPool(48);
                    java.util.concurrent.ExecutorCompletionService<String> cs = new java.util.concurrent.ExecutorCompletionService<>(ex);
                    int n = 0;
                    for (int i = 1; i < 255; i++) {
                        final String host = pre + i;
                        if (host.equals(me)) continue;
                        cs.submit(() -> {
                            try (java.net.Socket so = new java.net.Socket()) {
                                so.connect(new java.net.InetSocketAddress(host, DEFAULT_PORT), 350);
                            } catch (Exception e) { return null; }
                            String base = "http://" + host + ":" + DEFAULT_PORT + "/";
                            return isCapri(base) ? base : null;
                        });
                        n++;
                    }
                    String found = null;
                    long until = System.currentTimeMillis() + 15000;
                    for (int k = 0; k < n && found == null && System.currentTimeMillis() < until; k++) {
                        try {
                            java.util.concurrent.Future<String> f = cs.poll(until - System.currentTimeMillis(), java.util.concurrent.TimeUnit.MILLISECONDS);
                            if (f == null) break;
                            found = f.get();
                        } catch (Exception ignored) {}
                    }
                    ex.shutdownNow();
                    if (found != null) return found;
                }
            }
        } catch (Exception ignored) {}
        return null;
    }
}
