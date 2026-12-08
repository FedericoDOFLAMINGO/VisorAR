package com.visorar.app.ar;

import android.app.Activity;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.ar.core.ArCoreApk;

/**
 * Puente entre la app de Ionic y Google ARCore.
 * verificar(): dice si el celular es compatible con ARCore.
 * medir(): abre MedirActivity y regresa la distancia entre dos puntos en centímetros.
 */
@CapacitorPlugin(name = "ArMedidor")
public class ArMedidorPlugin extends Plugin {

    private static final int MAX_REINTENTOS = 10;

    @PluginMethod
    public void verificar(PluginCall call) {
        revisar(call, 0);
    }

    private void revisar(PluginCall call, int intento) {
        ArCoreApk.Availability disponibilidad = ArCoreApk.getInstance().checkAvailability(getContext());
        // La primera consulta puede ser "transitoria" mientras ARCore revisa el equipo: se reintenta.
        if (disponibilidad.isTransient() && intento < MAX_REINTENTOS) {
            new Handler(Looper.getMainLooper()).postDelayed(() -> revisar(call, intento + 1), 250);
            return;
        }
        JSObject r = new JSObject();
        r.put("disponible", disponibilidad.isSupported());
        r.put("estado", disponibilidad.name());
        call.resolve(r);
    }

    @PluginMethod
    public void medir(PluginCall call) {
        Intent intent = new Intent(getContext(), MedirActivity.class);
        startActivityForResult(call, intent, "alTerminarMedicion");
    }

    @ActivityCallback
    private void alTerminarMedicion(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent datos = result.getData();
        if (result.getResultCode() == Activity.RESULT_OK && datos != null) {
            JSObject r = new JSObject();
            r.put("distanciaCm", datos.getDoubleExtra(MedirActivity.EXTRA_DISTANCIA_CM, 0));
            call.resolve(r);
            return;
        }
        String codigo = datos != null ? datos.getStringExtra(MedirActivity.EXTRA_CODIGO) : null;
        String mensaje = datos != null ? datos.getStringExtra(MedirActivity.EXTRA_MENSAJE) : null;
        if (codigo == null) codigo = "CANCELADO";
        if (mensaje == null) mensaje = "Medición cancelada.";
        call.reject(mensaje, codigo);
    }
}
