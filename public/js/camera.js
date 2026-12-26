/**
 * OliveCalc Camera Module
 * - Probes navigator.mediaDevices.getUserMedia (rear camera) when user activates camera
 * - Falls back to <input type="file" accept="image/*" capture="environment">
 * - Compresses captured images on an offscreen canvas (max 640px, JPEG)
 */
(function (root) {
  var MAX_WIDTH = 640;
  var JPEG_QUALITY = 0.72;

  function canUseGetUserMedia() {
    return Boolean(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }

  function compressDataUrl(dataUrl, callback) {
    var img = new Image();
    img.onload = function () {
      var w = img.width || 1;
      var h = img.height || 1;
      if (w > MAX_WIDTH) {
        h = Math.round((h * MAX_WIDTH) / w);
        w = MAX_WIDTH;
      }
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      var outUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
      var base64 = outUrl.replace(/^data:image\/jpeg;base64,/, '');
      var bytes = Math.ceil((base64.length * 3) / 4);
      callback(null, {
        mimeType: 'image/jpeg',
        base64: base64,
        dataUrl: outUrl,
        sizeKB: Math.round(bytes / 1024),
        width: w,
        height: h
      });
    };
    img.onerror = function () {
      callback('Failed to read image.', null);
    };
    img.src = dataUrl;
  }

  function readFileInput(fileInput, callback) {
    if (!fileInput || !fileInput.files || !fileInput.files[0]) {
      callback('No image selected.', null);
      return;
    }
    var file = fileInput.files[0];
    var reader = new FileReader();
    reader.onload = function (ev) {
      compressDataUrl(ev.target.result, callback);
    };
    reader.onerror = function () {
      callback('File read error.', null);
    };
    reader.readAsDataURL(file);
  }

  function probeStream(callback) {
    if (!canUseGetUserMedia()) {
      callback('getUserMedia unavailable; use file capture fallback.', null);
      return;
    }
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false
    }).then(function (stream) {
      // Stop immediately after capability probe to preserve battery & RAM on IT9310
      var tracks = stream.getTracks ? stream.getTracks() : [];
      for (var i = 0; i < tracks.length; i++) {
        if (tracks[i].stop) { tracks[i].stop(); }
      }
      callback(null, true);
    }).catch(function () {
      callback('Camera denied or unavailable. Use file fallback.', null);
    });
  }

  var api = {
    canUseGetUserMedia: canUseGetUserMedia,
    readFileInput: readFileInput,
    compressDataUrl: compressDataUrl,
    probeStream: probeStream
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.OliveCalcCamera = api;
  }
})(typeof window !== 'undefined' ? window : this);
