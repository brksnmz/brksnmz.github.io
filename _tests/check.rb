# Run after Jekyll builds. Nokogiri is provided by the GitHub Pages bundle.
require "json"
require "nokogiri"
require "uri"
require "yaml"

root = File.expand_path(ARGV.fetch(0, "_site"))
pages = Dir.glob("**/*.html", base: root).to_h do |path|
  [path, Nokogiri::HTML5(File.read(File.join(root, path)))]
end

%w[index.html research/index.html teaching/index.html workshops/index.html
   imprint/index.html cv/index.html 404.html].each { |path| pages.fetch(path) }
abort "Design references in build" unless Dir.glob("**/*redesign-reference*", base: root).empty?

pages.each do |path, page|
  ids = page.css("[id]").map { |element| element["id"] }
  abort "Duplicate ID in #{path}" unless ids.uniq == ids
  page.css("[aria-controls], [aria-labelledby]").each do |node|
    (node["aria-controls"] || node["aria-labelledby"]).split.each do |id|
      abort "Missing #{id} in #{path}" unless ids.include?(id)
    end
  end
  page.css("a[href], link[href], [src]").each do |node|
    href = node["href"] || node["src"]
    uri = URI.parse(href)
    next if uri.scheme || uri.host

    target = uri.path.empty? ? path : File.expand_path(uri.path, File.dirname("/#{path}")).delete_prefix("/")
    target = File.join(target, "index.html") if File.directory?(File.join(root, target))
    abort "Broken link #{href} in #{path}" unless File.file?(File.join(root, target))
    if uri.fragment && pages.key?(target)
      abort "Missing anchor #{href} in #{path}" unless pages[target].at_css("[id='#{uri.fragment}']")
    end
  end
end

papers = JSON.parse(File.read("_data/publications.json"))
research = pages.fetch("research/index.html")
abort "Incorrect publications heading" unless research.at_css("#publications")&.text == "Publications"
abort "Hidden publications" if research.at_css("[hidden] .paper, .paper[hidden]")
years = papers.map { |paper| paper.fetch("year") }.uniq.sort.reverse
abort "Incorrect year order" unless research.css(".year h3").map { |item| item.text.to_i } == years
abort "Duplicate DOI" unless papers.map { |p| p.fetch("doi") }.uniq.size == papers.size
abort "Missing publication" unless research.css(".paper").size == papers.size
papers.each do |paper|
  id = paper.fetch("id")
  abort "Invalid paper ID #{id}" unless id.match?(/\A[a-z][a-z0-9-]*\z/)
  article = research.at_css(".paper##{id}")
  abort "Missing title for #{id}" unless article&.at_css("h4")&.text == paper.fetch("title")
  abort "Missing author emphasis for #{id}" unless article.at_css(".authors strong")
  abstract = paper.fetch("abstract")
  abort "Missing or altered abstract for #{id}" if abstract.strip.empty? || article.at_css("#abstract-#{id}")&.text != abstract
  controls = article.css(".actions button")
  abort "Unexpected controls for #{id}" unless controls.size == 1 && controls.first["aria-controls"] == "abstract-#{id}"
end

courses = YAML.safe_load(File.read("03_teaching.markdown").split(/^---\s*$/, 3).fetch(1))
teaching = pages.fetch("teaching/index.html")
courses.fetch("current").each do |course|
  item = teaching.at_css(".course##{course.fetch('id')}")
  abort "Missing course #{course['title']}" unless item&.at_css("h3")&.text == course.fetch("title")
  urls = item.css("a").map { |link| link["href"] }
  abort "Missing course resources" unless urls == course.fetch("resources").map { |resource| resource.fetch("url") }
end
courses.fetch("previous").each do |group|
  period = teaching.at_css(".teaching-period##{group.fetch('id')}")
  expected = group.fetch("courses").map { |course| course.fetch_values("title", "level") }
  rows = period&.css("li")&.map { |row| row.css("span").map(&:text) }
  abort "Incorrect past courses at #{group['institution']}" unless rows == expected
end

puts "Checked #{pages.size} pages, #{papers.size} publications and the current and past courses."
