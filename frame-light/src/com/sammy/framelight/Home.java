package com.sammy.framelight;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.provider.Settings;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/* The frame's home screen, so it's what opens after a restart. It starts the light and opens the dashboard.
   It takes over from the older Frame Starter app and looks and works the same. */
public class Home extends Activity {
    private static final String FULLY = "de.ozerov.fully", TAG = "FrameLight";
    private final Handler h = new Handler();
    private TextView text;

    private final Runnable light = new Runnable() { @Override public void run() { startService(new Intent(Home.this, Light.class)); } };
    private final Runnable open = new Runnable() { @Override public void run() {
        h.postDelayed(this, 10000); /* tries again while this screen is still up */
        try {
            Intent i = getPackageManager().getLaunchIntentForPackage(FULLY);
            if (i == null) { text.setText("Fully Kiosk Browser isn't installed"); return; }
            Log.i(TAG, "opening Fully"); startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) { Log.e(TAG, "could not open Fully", e); }
    } };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setBackgroundColor(Color.rgb(11, 16, 20));
        text = new TextView(this); text.setTextColor(Color.rgb(233, 240, 244)); text.setTextSize(28); text.setGravity(Gravity.CENTER); text.setPadding(0, 0, 0, 40); l.addView(text);
        Button wifi = new Button(this); wifi.setText("Wi-Fi settings");
        wifi.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { h.removeCallbacks(open); startActivity(new Intent(Settings.ACTION_WIFI_SETTINGS)); } });
        l.addView(wifi, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        setContentView(l);
    }
    @Override protected void onResume() {
        super.onResume(); text.setText("Opening your dashboard…"); h.removeCallbacks(open); h.postDelayed(open, 5000);
        h.removeCallbacks(light); for (int s = 1; s < 5; s++) h.postDelayed(light, s * 1000); /* the frame can refuse it right at the start */
    }
    @Override protected void onPause() { h.removeCallbacks(open); super.onPause(); }
    @Override public void onBackPressed() { }
}
