package com.sammy.framelight;

import android.app.Notification;
import android.app.Service;
import android.content.Intent;
import android.os.IBinder;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;

import java.io.BufferedReader;
import java.io.FileReader;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;

/* Turns the frame's backlight fully off and on when the dashboard (night.js) asks. Android's own lowest
   brightness still glows. It only listens to the frame itself: http://127.0.0.1:8737/light?on=0&t=<time>
   The page repeats its request every 15 seconds. If it goes quiet for a minute, the light comes back on. */
public class Light extends Service {
    static final String TAG = "FrameLight", FILE = "/sys/class/disp/disp/attr/lcdbl", PAGE = "https://sammypars.github.io";
    static final int PORT = 8737, QUIET = 60000;
    private volatile boolean running = true;
    private ServerSocket server;
    private long heard, newest;

    @Override public IBinder onBind(Intent i) { return null; }
    @Override public int onStartCommand(Intent i, int flags, int id) { return START_STICKY; }

    @Override public void onCreate() {
        Log.i(TAG, "started, light is " + read());
        heard = SystemClock.elapsedRealtime();
        startForeground(1, new Notification.Builder(this).setSmallIcon(android.R.drawable.ic_menu_view)
            .setContentTitle("Frame Light").setContentText("Turns the screen's light off at night").setPriority(Notification.PRIORITY_MIN).build());
        new Thread() { @Override public void run() { listen(); } }.start();
        new Thread() { @Override public void run() { watch(); } }.start();
    }

    @Override public void onDestroy() {
        running = false;
        try { server.close(); } catch (Exception e) { }
        new Thread() { @Override public void run() { set(true); } }.start();
    }

    private void watch() {
        while (running) {
            SystemClock.sleep(5000);
            boolean quiet; synchronized (this) { quiet = SystemClock.elapsedRealtime() - heard > QUIET; }
            if (quiet && read() == 0) { Log.w(TAG, "the page went quiet, light back on"); set(true); }
        }
    }

    private void listen() {
        while (running) {
            try {
                server = new ServerSocket(PORT, 20, InetAddress.getByName("127.0.0.1"));
                while (running) {
                    final Socket s = server.accept();
                    /* one thread each, because browsers also open connections they don't use yet */
                    new Thread() { @Override public void run() { try { answer(s); } catch (Exception e) { Log.w(TAG, "request: " + e); } finally { try { s.close(); } catch (Exception e) { } } } }.start();
                }
            } catch (Exception e) { if (running) { Log.w(TAG, "listening: " + e); SystemClock.sleep(3000); } }
        }
    }

    private void answer(Socket s) throws Exception {
        s.setSoTimeout(5000);
        BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), "UTF-8"));
        String first = in.readLine(), line, origin = ""; if (first == null) return;
        while ((line = in.readLine()) != null && line.length() > 0) if (line.toLowerCase().startsWith("origin:")) origin = line.substring(7).trim();
        String status = "200 OK"; int now = read();
        if (!origin.equals(PAGE)) status = "403 Forbidden"; /* other websites can't touch the light */
        else if (first.startsWith("GET /light?")) {
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("on=([01])&t=(\\d{1,15})[ &]").matcher(first);
            if (m.find()) now = want(m.group(1).equals("1"), Long.parseLong(m.group(2))); else status = "400 Bad Request";
        } else if (!first.startsWith("OPTIONS ")) status = "404 Not Found";
        byte[] body = ("{\"light\":" + now + "}").getBytes("UTF-8");
        s.getOutputStream().write(("HTTP/1.1 " + status + "\r\nAccess-Control-Allow-Origin: " + PAGE + "\r\nAccess-Control-Allow-Private-Network: true\r\n"
            + "Content-Type: application/json\r\nCache-Control: no-store\r\nContent-Length: " + body.length + "\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
        s.getOutputStream().write(body); s.getOutputStream().flush();
    }

    /* t = when the page asked, so an older request that arrives late changes nothing */
    private synchronized int want(boolean on, long t) {
        heard = SystemClock.elapsedRealtime(); if (t < newest && newest - t < 60000) return read(); newest = t;
        if (on != (read() > 0)) set(on);
        return read();
    }

    private synchronized void set(boolean on) {
        int full = Math.max(20, Math.min(255, Settings.System.getInt(getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, 156)));
        try {
            Process p = new ProcessBuilder("/system/bin/su", "0", "sh", "-c", "echo " + (on ? full : 0) + " > " + FILE).redirectErrorStream(true).start();
            p.getOutputStream().close(); String said = new BufferedReader(new InputStreamReader(p.getInputStream())).readLine(); int code = p.waitFor();
            Log.i(TAG, (on ? "on" : "off") + ", light is now " + read() + (code == 0 && said == null ? "" : ", su said " + code + " " + said));
        } catch (Exception e) { Log.e(TAG, "couldn't change the light: " + e); }
    }

    private static int read() {
        try { BufferedReader r = new BufferedReader(new FileReader(FILE)); try { return Integer.parseInt(r.readLine().trim()); } finally { r.close(); } }
        catch (Exception e) { return -1; }
    }
}
