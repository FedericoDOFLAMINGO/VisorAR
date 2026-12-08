package com.visorar.app.ar;

import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import com.google.ar.core.Coordinates2d;
import com.google.ar.core.Frame;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;

/** Dibuja la imagen de la cámara que entrega ARCore como fondo de la pantalla (OpenGL ES 2.0). */
class FondoCamaraRenderer {

    private static final String VERTEX =
        "attribute vec4 a_Position;\n" +
        "attribute vec2 a_TexCoord;\n" +
        "varying vec2 v_TexCoord;\n" +
        "void main() {\n" +
        "  gl_Position = a_Position;\n" +
        "  v_TexCoord = a_TexCoord;\n" +
        "}\n";

    private static final String FRAGMENT =
        "#extension GL_OES_EGL_image_external : require\n" +
        "precision mediump float;\n" +
        "varying vec2 v_TexCoord;\n" +
        "uniform samplerExternalOES sTexture;\n" +
        "void main() {\n" +
        "  gl_FragColor = texture2D(sTexture, v_TexCoord);\n" +
        "}\n";

    private static final float[] QUAD = { -1f, -1f, -1f, +1f, +1f, -1f, +1f, +1f };

    private final FloatBuffer quadCoords = crearBuffer(QUAD.length);
    private final FloatBuffer quadTexCoords = crearBuffer(QUAD.length);
    private int programa;
    private int posicionAttrib;
    private int texCoordAttrib;
    private int texturaId = -1;

    int getTexturaId() {
        return texturaId;
    }

    void crearEnHiloGl() {
        int[] texturas = new int[1];
        GLES20.glGenTextures(1, texturas, 0);
        texturaId = texturas[0];
        int destino = GLES11Ext.GL_TEXTURE_EXTERNAL_OES;
        GLES20.glBindTexture(destino, texturaId);
        GLES20.glTexParameteri(destino, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE);
        GLES20.glTexParameteri(destino, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE);
        GLES20.glTexParameteri(destino, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR);
        GLES20.glTexParameteri(destino, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR);

        quadCoords.put(QUAD).position(0);

        programa = GLES20.glCreateProgram();
        GLES20.glAttachShader(programa, compilar(GLES20.GL_VERTEX_SHADER, VERTEX));
        GLES20.glAttachShader(programa, compilar(GLES20.GL_FRAGMENT_SHADER, FRAGMENT));
        GLES20.glLinkProgram(programa);
        posicionAttrib = GLES20.glGetAttribLocation(programa, "a_Position");
        texCoordAttrib = GLES20.glGetAttribLocation(programa, "a_TexCoord");
    }

    void dibujar(Frame frame) {
        // Ajusta las coordenadas de la textura cuando gira la pantalla o cambia su tamaño.
        if (frame.hasDisplayGeometryChanged()) {
            quadCoords.position(0);
            quadTexCoords.position(0);
            frame.transformCoordinates2d(
                Coordinates2d.OPENGL_NORMALIZED_DEVICE_COORDINATES, quadCoords,
                Coordinates2d.TEXTURE_NORMALIZED, quadTexCoords);
        }
        if (frame.getTimestamp() == 0) return; // la cámara aún no entrega imagen

        quadCoords.position(0);
        quadTexCoords.position(0);
        GLES20.glDisable(GLES20.GL_DEPTH_TEST);
        GLES20.glDepthMask(false);
        GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
        GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, texturaId);
        GLES20.glUseProgram(programa);
        GLES20.glVertexAttribPointer(posicionAttrib, 2, GLES20.GL_FLOAT, false, 0, quadCoords);
        GLES20.glVertexAttribPointer(texCoordAttrib, 2, GLES20.GL_FLOAT, false, 0, quadTexCoords);
        GLES20.glEnableVertexAttribArray(posicionAttrib);
        GLES20.glEnableVertexAttribArray(texCoordAttrib);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        GLES20.glDisableVertexAttribArray(posicionAttrib);
        GLES20.glDisableVertexAttribArray(texCoordAttrib);
        GLES20.glDepthMask(true);
        GLES20.glEnable(GLES20.GL_DEPTH_TEST);
    }

    private static FloatBuffer crearBuffer(int floats) {
        return ByteBuffer.allocateDirect(floats * 4).order(ByteOrder.nativeOrder()).asFloatBuffer();
    }

    private static int compilar(int tipo, String codigo) {
        int shader = GLES20.glCreateShader(tipo);
        GLES20.glShaderSource(shader, codigo);
        GLES20.glCompileShader(shader);
        return shader;
    }
}
