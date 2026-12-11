(function () {
  try {
    var theme = localStorage.getItem("waskita-theme") || "light";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "light");
  }
})();
