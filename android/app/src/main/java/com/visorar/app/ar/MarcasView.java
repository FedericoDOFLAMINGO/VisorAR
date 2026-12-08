package com.visorar.app.ar;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.view.View;

/** Capa encima de la cámara: dibuja los puntos tocados, la línea entre ellos y la mira del centro. */
class MarcasView extends View {

    private final Paint punto = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint borde = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint linea = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint mira = new Paint(Paint.ANTI_ALIAS_FLAG);
    private float[] puntos = new float[0]; // x0, y0, x1, y1 en píxeles de pantalla
    private boolean miraLista = false;

    MarcasView(Context context) {
        super(context);
        float d = getResources().getDisplayMetrics().density;
        punto.setColor(Color.rgb(245, 179, 1));
        borde.setColor(Color.WHITE);
        borde.setStyle(Paint.Style.STROKE);
        borde.setStrokeWidth(3 * d);
        linea.setColor(Color.WHITE);
        linea.setStrokeWidth(4 * d);
        mira.setStyle(Paint.Style.STROKE);
        mira.setStrokeWidth(3 * d);
    }

    void setEstado(float[] nuevos, boolean lista) {
        puntos = nuevos;
        miraLista = lista;
        invalidate();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float d = getResources().getDisplayMetrics().density;
        // Mira del centro: amarilla cuando encontró superficie, blanca transparente cuando no.
        float cx = getWidth() / 2f;
        float cy = getHeight() / 2f;
        mira.setColor(miraLista ? Color.rgb(245, 179, 1) : Color.argb(150, 255, 255, 255));
        canvas.drawCircle(cx, cy, 22 * d, mira);
        canvas.drawCircle(cx, cy, 3 * d, mira);
        // Mientras falta el segundo punto, una línea guía del primero a la mira.
        if (puntos.length == 2 && miraLista) canvas.drawLine(puntos[0], puntos[1], cx, cy, linea);
        if (puntos.length >= 4) canvas.drawLine(puntos[0], puntos[1], puntos[2], puntos[3], linea);
        for (int i = 0; i + 1 < puntos.length; i += 2) {
            canvas.drawCircle(puntos[i], puntos[i + 1], 9 * d, punto);
            canvas.drawCircle(puntos[i], puntos[i + 1], 9 * d, borde);
        }
    }
}
