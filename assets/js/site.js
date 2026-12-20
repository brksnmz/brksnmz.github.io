(() => {
  const target = button => document.getElementById(button.getAttribute('aria-controls'))
  function disclose(button, expanded) {
    button.setAttribute('aria-expanded', String(expanded))
    target(button).hidden = !expanded
  }
  const buttons = document.querySelectorAll('.actions button[aria-expanded]')
  for (const button of buttons) {
    disclose(button, button.getAttribute('aria-expanded') === 'true')
    button.addEventListener('click', () => disclose(button, target(button).hidden))
    button.hidden = false
  }

  // Open an abstract when the URL points directly to it.
  function revealFragment() {
    const fragment = document.getElementById(location.hash.slice(1))
    if (!fragment?.hidden) return
    for (const button of buttons) {
      if (target(button) === fragment) {
        disclose(button, true)
        fragment.scrollIntoView()
        return
      }
    }
  }
  revealFragment()
  window.addEventListener('hashchange', revealFragment)
})()
