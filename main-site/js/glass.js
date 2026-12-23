// What is liquid glass here: the top bar, the windows and the toast.
// The maker card and what is in it are content, so they stay plain.

import { startGlass } from "./glass-page.js";

startGlass({
  lens: [".topbar", ".modal", ".toast"],
});
