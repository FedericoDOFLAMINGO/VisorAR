package com.visorar.app.ar;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.opengl.GLES20;
import android.opengl.GLSurfaceView;
import android.opengl.Matrix;
import android.os.Bundle;
import android.util.Log;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.google.ar.core.Anchor;
import com.google.ar.core.ArCoreApk;
import com.google.ar.core.Camera;
import com.google.ar.core.Config;
import com.google.ar.core.Frame;
import com.google.ar.core.HitResult;
import com.google.ar.core.Plane;
import com.google.ar.core.Point;
import com.google.ar.core.Pose;
import com.google.ar.core.Session;
import com.google.ar.core.Trackable;
import com.google.ar.core.TrackingState;
import com.google.ar.core.exceptions.CameraNotAvailableException;
import com.google.ar.core.exceptions.UnavailableDeviceNotCompatibleException;
import com.google.ar.core.exceptions.UnavailableUserDeclinedInstallationException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

/**
 * Pantalla nativa de medición con Google ARCore.
 * El usuario toca dos puntos sobre una superficie detectada y se calcula la distancia en línea recta.
 * El video de la cámara solo se procesa aquí, en el celular: no se guarda ni se envía.
 */
public class MedirActivity extends AppCompatActivity implements GLSurfaceView.Renderer {

    static final String EXTRA_DISTANCIA_CM = "distanciaCm";
    static final String EXTRA_CODIGO = "codigo";
    static final String EXTRA_MENSAJE = "mensaje";
    private static final int PERMISO_CAMARA = 41;

    private GLSurfaceView glView;
    private MarcasView marcas;
    private TextView estado;
    private TextView distanciaTexto;
    private Button guardar;

    private final FondoCamaraRenderer fondo = new FondoCamaraRenderer();
    private final ConcurrentLinkedQueue<float[]> toques = new ConcurrentLinkedQueue<>();
    private final List<Anchor> anclas = new ArrayList<>(); // solo se toca desde el hilo de OpenGL
    private final float[] vista = new float[16];
    private final float[] proyeccion = new float[16];
    private final float[] vistaProyeccion = new float[16];

    private Session sesion;
    private boolean instalacionPedida = false;
    private volatile boolean reiniciar = false;
    private volatile double distanciaCm = -1;
    private int ancho;
    private int alto;
    private int rotacion = Surface.ROTATION_0;
    private volatile boolean geometriaCambio = true;
    private String ultimoEstado = "";
    private double ultimaCm = -2;
    private boolean ultimaMira = false;
    private float[] ultimosPuntos = new float[0];
    private final AtomicBoolean actualizacionPendiente = new AtomicBoolean(false);
    private volatile boolean errorMostrado = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        construirPantalla();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                terminar(RESULT_CANCELED, "CANCELADO", "Medición cancelada.");
            }
        });
    }

    // ---------------- Interfaz ----------------

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private void construirPantalla() {
        FrameLayout raiz = new FrameLayout(this);

        glView = new GLSurfaceView(this);
        glView.setPreserveEGLContextOnPause(true);
        glView.setEGLContextClientVersion(2);
        glView.setEGLConfigChooser(8, 8, 8, 8, 16, 0);
        glView.setRenderer(this);
        glView.setRenderMode(GLSurfaceView.RENDERMODE_CONTINUOUSLY);
        glView.setWillNotDraw(false);
        glView.setOnTouchListener((v, e) -> {
            if (e.getAction() == MotionEvent.ACTION_UP) {
                toques.offer(new float[] { e.getX(), e.getY() });
                v.performClick();
            }
            return true;
        });
        raiz.addView(glView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        marcas = new MarcasView(this);
        raiz.addView(marcas, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // Barra superior: cancelar
        Button cancelar = boton("Cancelar", false);
        cancelar.setOnClickListener(v -> terminar(RESULT_CANCELED, "CANCELADO", "Medición cancelada."));
        FrameLayout.LayoutParams lpCancelar = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP | Gravity.START);
        lpCancelar.setMargins(dp(16), dp(36), 0, 0);
        raiz.addView(cancelar, lpCancelar);

        // Panel inferior: estado, distancia y botones
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(20), dp(16), dp(20), dp(24));
        GradientDrawable fondoPanel = new GradientDrawable();
        fondoPanel.setColor(Color.argb(225, 11, 58, 74));
        fondoPanel.setCornerRadii(new float[] { dp(24), dp(24), dp(24), dp(24), 0, 0, 0, 0 });
        panel.setBackground(fondoPanel);

        estado = new TextView(this);
        estado.setTextColor(Color.rgb(185, 212, 219));
        estado.setTextSize(15);
        estado.setText("Mueve el celular despacio para detectar el piso.");
        panel.addView(estado);

        distanciaTexto = new TextView(this);
        distanciaTexto.setTextColor(Color.WHITE);
        distanciaTexto.setTextSize(34);
        distanciaTexto.setText("— cm");
        distanciaTexto.setPadding(0, dp(4), 0, dp(4));
        panel.addView(distanciaTexto);

        TextView aviso = new TextView(this);
        aviso.setTextColor(Color.rgb(185, 212, 219));
        aviso.setTextSize(12);
        aviso.setText("Medida aproximada: puede variar unos centímetros según la luz y la superficie.");
        panel.addView(aviso);

        LinearLayout botones = new LinearLayout(this);
        botones.setOrientation(LinearLayout.HORIZONTAL);
        botones.setPadding(0, dp(12), 0, 0);
        Button otraVez = boton("Reiniciar", false);
        otraVez.setOnClickListener(v -> reiniciar = true);
        guardar = boton("Usar medida", true);
        guardar.setEnabled(false);
        guardar.setAlpha(0.5f);
        guardar.setOnClickListener(v -> {
            if (distanciaCm > 0) {
                Intent datos = new Intent();
                datos.putExtra(EXTRA_DISTANCIA_CM, distanciaCm);
                setResult(RESULT_OK, datos);
                finish();
            }
        });
        LinearLayout.LayoutParams lpBoton = new LinearLayout.LayoutParams(0, dp(52), 1f);
        lpBoton.setMargins(0, 0, dp(8), 0);
        botones.addView(otraVez, lpBoton);
        botones.addView(guardar, new LinearLayout.LayoutParams(0, dp(52), 1f));
        panel.addView(botones);

        raiz.addView(panel, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));
        setContentView(raiz);
    }

    private Button boton(String texto, boolean principal) {
        Button b = new Button(this);
        b.setText(texto);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTextColor(principal ? Color.rgb(11, 58, 74) : Color.WHITE);
        GradientDrawable f = new GradientDrawable();
        f.setCornerRadius(dp(14));
        if (principal) f.setColor(Color.rgb(245, 179, 1));
        else {
            f.setColor(Color.argb(90, 0, 0, 0));
            f.setStroke(dp(1), Color.argb(160, 255, 255, 255));
        }
        b.setBackground(f);
        b.setPadding(dp(16), 0, dp(16), 0);
        return b;
    }

    /** Actualiza la interfaz solo si algo cambió y sin encimar actualizaciones (evita que se trabe). */
    private void mostrarEstado(String texto, double cm, float[] puntosPantalla, boolean miraLista) {
        boolean igual = texto.equals(ultimoEstado) && cm == ultimaCm && miraLista == ultimaMira
            && casiIguales(puntosPantalla, ultimosPuntos);
        if (igual || actualizacionPendiente.get()) return;
        actualizacionPendiente.set(true);
        ultimoEstado = texto;
        ultimaCm = cm;
        ultimaMira = miraLista;
        ultimosPuntos = puntosPantalla;
        runOnUiThread(() -> {
            estado.setText(texto);
            distanciaTexto.setText(cm > 0 ? formato(cm) : "— cm");
            guardar.setEnabled(cm > 0);
            guardar.setAlpha(cm > 0 ? 1f : 0.5f);
            marcas.setEstado(puntosPantalla, miraLista);
            actualizacionPendiente.set(false);
        });
    }

    private static boolean casiIguales(float[] a, float[] b) {
        if (a.length != b.length) return false;
        for (int i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1.5f) return false;
        return true;
    }

    private static String formato(double cm) {
        if (cm >= 100) return String.format(Locale.US, "%.2f m", cm / 100);
        return String.format(Locale.US, "%.1f cm", cm);
    }

    // ---------------- Ciclo de vida y ARCore ----------------

    @Override
    protected void onResume() {
        super.onResume();
        if (sesion == null) {
            // Permiso bajo demanda: la cámara se pide solo al entrar a medir.
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[] { Manifest.permission.CAMERA }, PERMISO_CAMARA);
                return;
            }
            try {
                ArCoreApk.InstallStatus estadoInstalacion = ArCoreApk.getInstance().requestInstall(this, !instalacionPedida);
                if (estadoInstalacion == ArCoreApk.InstallStatus.INSTALL_REQUESTED) {
                    instalacionPedida = true;
                    return; // Play Store se abre; al volver se llama otra vez onResume
                }
                sesion = new Session(this);
                Config config = new Config(sesion);
                config.setPlaneFindingMode(Config.PlaneFindingMode.HORIZONTAL_AND_VERTICAL);
                config.setFocusMode(Config.FocusMode.AUTO);
                config.setUpdateMode(Config.UpdateMode.LATEST_CAMERA_IMAGE);
                sesion.configure(config);
            } catch (UnavailableDeviceNotCompatibleException e) {
                terminar(RESULT_CANCELED, "NO_COMPATIBLE", "Este celular no es compatible con ARCore.");
                return;
            } catch (UnavailableUserDeclinedInstallationException e) {
                terminar(RESULT_CANCELED, "NO_COMPATIBLE", "Para medir hay que instalar Google Play Services para AR.");
                return;
            } catch (Exception e) {
                terminar(RESULT_CANCELED, "ERROR", "No se pudo iniciar ARCore: " + e.getMessage());
                return;
            }
        }
        try {
            sesion.resume();
        } catch (CameraNotAvailableException e) {
            terminar(RESULT_CANCELED, "ERROR", "La cámara no está disponible. Cierra otras apps que la usen.");
            return;
        }
        glView.onResume();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (sesion != null) {
            glView.onPause();
            sesion.pause();
        }
    }

    @Override
    protected void onDestroy() {
        if (sesion != null) {
            sesion.close();
            sesion = null;
        }
        super.onDestroy();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != PERMISO_CAMARA) return;
        if (grantResults.length == 0 || grantResults[0] != PackageManager.PERMISSION_GRANTED) {
            terminar(RESULT_CANCELED, "SIN_PERMISO",
                "Sin la cámara no se puede medir. Puedes activarla en Ajustes > Apps > VisorAR > Permisos, o capturar la medida a mano.");
        }
        // Si se concedió, onResume se vuelve a llamar y crea la sesión.
    }


    private void terminar(int codigoResultado, String codigo, String mensaje) {
        Intent datos = new Intent();
        datos.putExtra(EXTRA_CODIGO, codigo);
        datos.putExtra(EXTRA_MENSAJE, mensaje);
        setResult(codigoResultado, datos);
        finish();
    }

    // ---------------- OpenGL (hilo de dibujo) ----------------

    @Override
    public void onSurfaceCreated(GL10 gl, EGLConfig config) {
        GLES20.glClearColor(0f, 0f, 0f, 1f);
        fondo.crearEnHiloGl();
    }

    @Override
    public void onSurfaceChanged(GL10 gl, int width, int height) {
        ancho = width;
        alto = height;
        GLES20.glViewport(0, 0, width, height);
        rotacion = rotacionPantalla();
        geometriaCambio = true;
    }

    @SuppressWarnings("deprecation")
    private int rotacionPantalla() {
        return getWindowManager().getDefaultDisplay().getRotation();
    }

    @Override
    public void onDrawFrame(GL10 gl) {
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT | GLES20.GL_DEPTH_BUFFER_BIT);
        Session s = sesion;
        if (s == null || ancho == 0) return;

        try {
            if (geometriaCambio) {
                s.setDisplayGeometry(rotacion, ancho, alto);
                geometriaCambio = false;
            }
            s.setCameraTextureName(fondo.getTexturaId());
            Frame frame = s.update();
            Camera camara = frame.getCamera();
            fondo.dibujar(frame);

            if (reiniciar) {
                for (Anchor a : anclas) a.detach();
                anclas.clear();
                toques.clear();
                reiniciar = false;
            }

            boolean rastreando = camara.getTrackingState() == TrackingState.TRACKING;
            // La mira del centro busca una superficie en cada cuadro; al tocar, el punto se pone ahí.
            HitResult enMira = rastreando ? buscarSuperficie(frame, ancho / 2f, alto / 2f) : null;
            float[] toque = toques.poll();
            if (toque != null && enMira != null) {
                if (anclas.size() >= 2) {
                    for (Anchor a : anclas) a.detach();
                    anclas.clear();
                }
                anclas.add(enMira.createAnchor());
            }

            // Distancia en línea recta entre los dos puntos (ARCore trabaja en metros).
            double cm = -1;
            if (anclas.size() == 2) {
                Pose a = anclas.get(0).getPose();
                Pose b = anclas.get(1).getPose();
                float dx = a.tx() - b.tx();
                float dy = a.ty() - b.ty();
                float dz = a.tz() - b.tz();
                cm = Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz) * 1000.0) / 10.0;
            }
            distanciaCm = cm;

            mostrarEstado(textoEstado(rastreando, enMira != null), cm, proyectarAnclas(camara), enMira != null);
        } catch (Throwable t) {
            // Un cuadro con error no debe cerrar la app; se registra en Logcat y se intenta con el siguiente.
            Log.e("VisorAR-AR", "Error en el cuadro de ARCore", t);
            if (!errorMostrado) {
                errorMostrado = true;
                runOnUiThread(() -> estado.setText("Error de ARCore: " + t.getMessage()));
            }
        }
    }

    /** Regresa el primer punto válido sobre un plano detectado (o un punto con superficie estimada). */
    private HitResult buscarSuperficie(Frame frame, float x, float y) {
        for (HitResult hit : frame.hitTest(x, y)) {
            Trackable t = hit.getTrackable();
            boolean enPlano = t instanceof Plane && ((Plane) t).isPoseInPolygon(hit.getHitPose());
            boolean enPunto = t instanceof Point && ((Point) t).getOrientationMode() == Point.OrientationMode.ESTIMATED_SURFACE_NORMAL;
            if (enPlano || enPunto) return hit;
        }
        return null;
    }

    private String textoEstado(boolean rastreando, boolean miraLista) {
        if (!rastreando) return "Mueve el celular despacio de lado a lado para detectar el espacio.";
        if (!miraLista) return "Apunta la mira al piso o a una pared con buena luz y textura.";
        if (anclas.isEmpty()) return "Mira lista. Toca la pantalla para poner el primer punto.";
        if (anclas.size() == 1) return "Mueve la mira al segundo punto y toca la pantalla.";
        return "Listo. Toca otra vez para empezar una medida nueva.";
    }

    /** Convierte la posición 3D de cada punto a píxeles de pantalla para dibujarlo encima. */
    private float[] proyectarAnclas(Camera camara) {
        camara.getViewMatrix(vista, 0);
        camara.getProjectionMatrix(proyeccion, 0, 0.05f, 100f);
        Matrix.multiplyMM(vistaProyeccion, 0, proyeccion, 0, vista, 0);

        List<Float> res = new ArrayList<>();
        float[] mundo = new float[4];
        float[] clip = new float[4];
        for (Anchor a : anclas) {
            if (a.getTrackingState() != TrackingState.TRACKING) continue;
            Pose p = a.getPose();
            mundo[0] = p.tx();
            mundo[1] = p.ty();
            mundo[2] = p.tz();
            mundo[3] = 1f;
            Matrix.multiplyMV(clip, 0, vistaProyeccion, 0, mundo, 0);
            if (clip[3] <= 0) continue; // detrás de la cámara
            float x = (clip[0] / clip[3] + 1f) / 2f * ancho;
            float y = (1f - clip[1] / clip[3]) / 2f * alto;
            res.add(x);
            res.add(y);
        }
        float[] salida = new float[res.size()];
        for (int i = 0; i < salida.length; i++) salida[i] = res.get(i);
        return salida;
    }
}
