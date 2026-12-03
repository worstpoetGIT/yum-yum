package io.github.worstpoetgit.yumyum;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

/**
 * A link shared to Yum Yum (the share sheet sends it as text) is turned into yumyum://share?u=<link>, the same
 * link the iPhone's share extension opens, so the web app handles both the same way (App plugin: appUrlOpen / getLaunchUrl).
 */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        setIntent(asShareLink(getIntent()));
        super.onCreate(savedInstanceState);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(asShareLink(intent));
    }

    private static Intent asShareLink(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return intent;
        String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        if (text == null || text.trim().isEmpty()) return intent;
        Intent view = new Intent(Intent.ACTION_VIEW, Uri.parse("yumyum://share?u=" + Uri.encode(text.trim())));
        view.setPackage(intent.getPackage());
        return view;
    }
}
