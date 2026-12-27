package pt.magna.xadrez;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;

/**
 * Atualiza o conteúdo do jogo sem reinstalar o APK.
 * Um manifesto assinado diz que ficheiros compõem cada versão (caminho e SHA-256). Só se descarrega o que mudou.
 * Uma versão nova só entra completa e verificada; se não arrancar duas vezes seguidas, volta-se à anterior de fábrica.
 */
class Updater {
    static final int SHELL = 2; // sobe quando a parte nativa ganha funções de que o jogo passa a depender
    private static final int MAX_FILE = 16 << 20;

    interface Listener { void state(String state, String name); }
    interface Assets { InputStream open(String path) throws IOException; }

    /** Uma versão do jogo: número, nome e o mapa caminho -> SHA-256. */
    static class Version {
        final int v, shell; final String name, base; final Map<String, String> files = new HashMap<String, String>();
        Version(String json) throws JSONException {
            JSONObject o = new JSONObject(json), f = o.getJSONObject("files");
            v = o.getInt("v"); shell = o.optInt("shell", 1); name = o.getString("name"); base = o.optString("base", "");
            for (Iterator<String> i = f.keys(); i.hasNext(); ) { String k = i.next(); files.put(k, f.getString(k)); }
        }
    }

    private final File dir; private final Assets assets; private final String url; private final PublicKey key;
    private final Version factory; private final Set<String> factoryHashes = new HashSet<String>();
    private volatile Version active; private volatile String ready; private boolean running;

    Updater(File dir, Assets assets, String url) throws IOException, JSONException, GeneralSecurityException {
        this.dir = dir; this.assets = assets; this.url = url;
        dir.mkdirs();
        factory = new Version(new String(all(assets.open("www.json"), MAX_FILE), "UTF-8"));
        factoryHashes.addAll(factory.files.values());
        key = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(all(assets.open("pub.der"), 8192)));
        choose();
    }

    /** Decide que versão usar neste arranque. */
    private void choose() {
        active = factory;
        Version n = stored("next.json"), c = stored("current.json");
        if (n != null) { write("current.json", read("next.json")); new File(dir, "next.json").delete(); new File(dir, "tries").delete(); c = n; }
        if (c == null) return;
        int tries = number("tries");
        if (tries >= 2) { write("bad", String.valueOf(c.v)); new File(dir, "current.json").delete(); new File(dir, "tries").delete(); return; }
        write("tries", String.valueOf(tries + 1));
        active = c;
    }
    /** Lê um manifesto guardado, já verificado. Só serve se for mais novo do que o do APK e estiver completo. */
    private Version stored(String file) {
        try {
            String s = read(file); if (s == null) return null;
            Version x = verify(s); if (x.v <= factory.v || x.shell > SHELL) return null;
            for (String h : x.files.values()) if (!factoryHashes.contains(h) && !blob(h).isFile()) return null;
            return x;
        } catch (Exception e) { return null; }
    }
    /** O jogo chama isto quando acaba de arrancar bem. */
    synchronized void booted() { new File(dir, "tries").delete(); clean(); }
    /** Ativa já uma versão descarregada. Devolve false se não houver nenhuma. */
    synchronized boolean apply() { if (ready == null) return false; ready = null; choose(); return true; }

    String name() { return active.name; }
    int v() { return active.v; }

    InputStream open(String path) throws IOException {
        String h = active.files.get(path);
        if (h == null) throw new IOException(path);
        File b = blob(h);
        return b.isFile() ? new FileInputStream(b) : assets.open("www/" + factoryPath(path, h));
    }
    private String factoryPath(String path, String h) throws IOException {
        if (h.equals(factory.files.get(path))) return path;
        for (Map.Entry<String, String> e : factory.files.entrySet()) if (e.getValue().equals(h)) return e.getKey();
        throw new IOException(path);
    }

    /** Procura e descarrega. Corre fora do fio principal. */
    void check(boolean metered, boolean asked, Listener l) {
        synchronized (this) { if (running) return; running = true; }
        try {
            if (ready != null) { l.state("pronta", ready); return; }
            String body = new String(get(url + (url.contains("?") ? "&" : "?") + "t=" + System.currentTimeMillis() / 60000), "UTF-8");
            Version n = verify(body);
            if (n.v <= active.v || n.v == number("bad")) { l.state("atual", active.name); return; }
            if (n.shell > SHELL) { l.state("app", n.name); return; }
            Set<String> need = new HashSet<String>(); Map<String, String> from = new HashMap<String, String>();
            for (Map.Entry<String, String> e : n.files.entrySet()) if (!factoryHashes.contains(e.getValue()) && !blob(e.getValue()).isFile() && need.add(e.getValue())) from.put(e.getValue(), e.getKey());
            if (metered && !asked && need.size() > 25) { l.state("wifi", n.name); return; }
            l.state("baixar", n.name);
            for (String h : need) {
                byte[] b = get(n.base + from.get(h));
                if (!h.equals(sha(b))) throw new IOException("ficheiro alterado: " + from.get(h));
                File t = new File(dir, h + ".tmp"); put(t, b); if (!t.renameTo(blob(h))) throw new IOException("disco");
            }
            write("next.json", body); ready = n.name; l.state("pronta", n.name);
        } catch (Exception e) { l.state("erro", ""); } finally { synchronized (this) { running = false; } }
    }

    /** O manifesto vem dentro de um envelope {"m": texto, "s": assinatura em hexadecimal}. */
    private Version verify(String envelope) throws JSONException, IOException, GeneralSecurityException {
        JSONObject o = new JSONObject(envelope); String m = o.getString("m"), s = o.getString("s");
        Signature g = Signature.getInstance("SHA256withRSA"); g.initVerify(key); g.update(m.getBytes("UTF-8"));
        byte[] sig = new byte[s.length() / 2]; for (int i = 0; i < sig.length; i++) sig[i] = (byte) Integer.parseInt(s.substring(2 * i, 2 * i + 2), 16);
        if (!g.verify(sig)) throw new GeneralSecurityException("assinatura inválida");
        return new Version(m);
    }

    /** Apaga ficheiros que já nenhuma versão usa. */
    private void clean() {
        Set<String> keep = new HashSet<String>(active.files.values());
        Version n = stored("next.json"); if (n != null) keep.addAll(n.files.values());
        File[] l = dir.listFiles(); if (l == null || running) return;
        for (File f : l) if (f.getName().length() >= 64 && !keep.contains(f.getName())) f.delete();
    }

    private byte[] get(String u) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setRequestProperty("User-Agent", "Magna"); c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            return all(c.getInputStream(), MAX_FILE);
        } finally { c.disconnect(); }
    }
    private File blob(String h) { return new File(dir, h.matches("[0-9a-f]{64}") ? h : "invalido"); }
    static String sha(byte[] b) throws GeneralSecurityException {
        StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16)); return s.toString();
    }
    static byte[] all(InputStream in, int max) throws IOException {
        try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[32768]; int n; while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > max) throw new IOException("grande demais"); } return o.toByteArray(); } finally { in.close(); }
    }
    private static void put(File f, byte[] b) throws IOException { FileOutputStream o = new FileOutputStream(f); try { o.write(b); o.getFD().sync(); } finally { o.close(); } }
    private void write(String f, String s) { try { File t = new File(dir, f + ".tmp"); put(t, s.getBytes("UTF-8")); t.renameTo(new File(dir, f)); } catch (IOException e) { /* tenta-se no próximo arranque */ } }
    private String read(String f) { try { return new String(all(new FileInputStream(new File(dir, f)), MAX_FILE), "UTF-8"); } catch (IOException e) { return null; } }
    private int number(String f) { try { return Integer.parseInt(read(f)); } catch (RuntimeException e) { return 0; } }
}
