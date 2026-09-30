// 同步执行：在首帧前按上次保存的主题给启动遮罩上色，避免深色用户启动时白屏闪一下
;(function () {
  try {
    var saved = localStorage.getItem('devtoolsTheme') || localStorage.getItem('theme')
    var dark =
      saved === 'dark' ||
      saved === 'dark-theme' ||
      (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)
    if (dark) document.documentElement.classList.add('boot-dark')
  } catch (e) {}
})()
