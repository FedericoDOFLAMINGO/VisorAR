package com.visorar.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.visorar.app.ar.ArMedidorPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin propio de la app: medición con Google ARCore.
        registerPlugin(ArMedidorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
