# opencv-wechat-qr

The QR reader behind the Scan tab: OpenCV compiled to WebAssembly with
WeChat's QR code module, and WeChat's two small neural networks (one finds
codes, one sharpens small ones) embedded in the same file.

| | |
|---|---|
| File | `opencv-wechat-qr.js`, an ES module (`dist/wasm.mjs` renamed) |
| Source | npm `qr-scanner-wechat` 0.1.3 by Anthony Fu, MIT (see `LICENSE`) |
| Upstream | <https://github.com/antfu/qr-scanner-wechat> |
| OpenCV | 4.5.5 with `wechat_qrcode` from opencv_contrib, Apache-2.0 |
| Models | WeChat QRCode models, Apache-2.0, <https://github.com/WeChatCV/opencv_3rdparty> |
| SHA-256 | `0a6cc1f8e876893a071f613fde9f4caa0018f090015aafbef2b4644af841b862` |

The four embedded model files were checked against the MD5 sums that OpenCV's
own build pins for them (`detect.caffemodel 238e2b2d…`, `detect.prototxt
6fb4976b…`, `sr.caffemodel cbfcd603…`, `sr.prototxt 69db9992…`), and match.
The WebAssembly itself is the package author's build and was not rebuilt from
source here.

Only `/js/qr-reader-worker.js` loads it, inside a Web Worker. Two quirks of
this build that the worker works around:

- `cv` is exported as a promise of the module, so it must be awaited.
- `detectAndDecode` hangs on single-channel (grey) input. Pass RGBA.

To update it, replace the file, update the table above and bump `VERSION` in
`/sw.js`, which precaches it.
