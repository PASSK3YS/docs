// Only the local reader and its companion binary are loaded by this worker.
importScripts("./qr-reader.js");
ZXingWASM.prepareZXingModule({
  overrides: {
    locateFile: () => new URL("./zxing_reader.wasm", self.location.href).href,
  },
});
self.onmessage = async ({ data }) => {
  try {
    const codes = await ZXingWASM.readBarcodes(data, {
      formats: ["QRCode"],
      tryHarder: true,
      tryInvert: true,
      maxNumberOfSymbols: 16,
      textMode: "Plain",
    });
    self.postMessage(codes.map((code) => code.text));
  } catch {
    self.postMessage(null);
  }
};
