(() => {
  const section = document.querySelector('.past-teaching')
  const filter = section.querySelector('select')
  const periods = section.querySelectorAll('.teaching-period')
  const levels = [...section.querySelectorAll('.course-level')].map(label => label.textContent)
  for (const level of [...new Set(levels)].sort()) {
    filter.add(new Option(level, level))
  }

  function filterCourses() {
    let count = 0
    for (const period of periods) {
      const before = count
      for (const course of period.querySelectorAll('li')) {
        const level = course.querySelector('.course-level').textContent
        course.hidden = filter.value !== '' && filter.value !== level
        if (!course.hidden) count++
      }
      period.hidden = count === before
    }
    section.querySelector('[role="status"]').textContent = count === 1 ? '1 course' : count + ' courses'
  }

  filter.addEventListener('change', filterCourses)
  filter.parentElement.hidden = false
  filterCourses()
  // Keep direct links to an institution usable after filtering.
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1))
    if (target?.closest('.teaching-period[hidden]')) {
      filter.value = ''
      filterCourses()
      target.scrollIntoView()
    }
  })
})()
