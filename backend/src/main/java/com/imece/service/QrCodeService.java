package com.imece.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.Map;

// Draws QR codes on the server. The result is a data URI, so the page carries the image
// inside its own HTML: no second request, no file on disk, nothing sent to an outside service.
@Service
public class QrCodeService {

    private static final int SIZE = 220;

    public String toPngDataUri(String text) {
        try {
            // A one-module margin instead of the default four keeps the printed code compact;
            // scanners still find it because the page around it is white.
            BitMatrix matrix = new QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, SIZE, SIZE,
                    Map.of(EncodeHintType.MARGIN, 1));
            ByteArrayOutputStream png = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", png);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(png.toByteArray());
        } catch (WriterException | IOException e) {
            // Only possible for text far longer than a URL, or a broken image writer: a bug,
            // not bad input, so it surfaces as a 500.
            throw new IllegalStateException("Could not create QR code", e);
        }
    }
}
