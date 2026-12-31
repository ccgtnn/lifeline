// Included only in the Pages build. Use the game's own dialog to pause time.
function setupInstall(show) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'})
      .catch(error => console.warn('Lifeline не удалось сохранить для игры без сети', error))
  }

  const standalone = matchMedia('(display-mode: standalone)')
  if (standalone.matches || navigator.standalone) return

  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const brand = document.querySelector('header strong')
  const button = document.createElement('button')
  button.id = 'install'
  button.setAttribute('aria-label', 'Установить Lifeline')
  button.innerHTML = 'Lifeline<small>Установить ↓</small>'
  brand.lastChild.replaceWith(button)

  let deferred
  function installed() {
    deferred = null
    button.replaceWith('Lifeline')
  }
  window.addEventListener('appinstalled', installed)
  standalone.addEventListener('change', event => { if (event.matches) installed() })
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    deferred = event
  })

  button.addEventListener('click', async event => {
    event.stopPropagation()
    if (deferred) {
      const prompt = deferred
      deferred = null
      try {
        await prompt.prompt()
        await prompt.userChoice
        return
      } catch {
        // A stale or unavailable browser prompt still has a manual alternative.
      }
    }
    const instructions = apple
      ? '<p>Открой игру в Safari и нажми «Поделиться». Выбери <b>«На экран Домой»</b>. Если есть переключатель «Открыть как веб-приложение», включи его. Нажми «Добавить».</p>'
      : '<p>В Chrome открой меню <b>⋮</b> и выбери «Установить и создать ярлык» или «Добавить на главный экран», затем <b>«Установить»</b>.</p>'
    show('<h2>Установить Lifeline</h2>' + instructions +
      '<p class="note">Первый раз запусти игру с иконки при включённом интернете. Прогресс хранится на устройстве и может отличаться от сохранения в браузере.</p>')
  })
}
