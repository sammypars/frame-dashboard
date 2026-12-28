package com.sammy.framelight;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.view.WindowManager;

/* The frame only lets an app work in the background after it has opened a screen. So this is an invisible one that
   starts the light and closes itself a few seconds later. */
public class Open extends Activity {
    private final Handler h = new Handler();
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); getWindow().addFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        for (int s = 1; s < 4; s++) h.postDelayed(new Runnable() { @Override public void run() { startService(new Intent(Open.this, Light.class)); } }, s * 700);
        h.postDelayed(new Runnable() { @Override public void run() { finish(); } }, 3500);
    }
}
