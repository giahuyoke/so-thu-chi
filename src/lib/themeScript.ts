export const THEME_KEY = "so-thu-chi:theme";
export const THEME_EVENT = "so-thu-chi:theme-change";

/** Script chạy trước khi trang hiển thị để không bị nháy sai màu (đặt trong <head>). */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;
