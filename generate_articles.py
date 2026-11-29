import json
import re

from pathlib import Path
from html import escape
from string import Template
from urllib.parse import urlparse
from xml.etree.ElementTree import Element, SubElement, tostring


# ========================================
# CONFIGURATION
# ========================================

ROOT = Path(__file__).resolve().parent

DATA_FILE = ROOT / "evergreen.json"
TEMPLATE_FILE = ROOT / "article_template.html"
ARTICLE_FOLDER = ROOT / "articles"

SITE_URL = "https://hopelust.com"


# ========================================
# HELPER FUNCTIONS
# ========================================

def clean(value):

    return escape(str(value or ""), quote=True)


def slugify(title):

    slug = title.lower()

    slug = re.sub(r"[^a-z0-9]+", "-", slug)

    return slug.strip("-")


def valid_external_url(url):

    parsed = urlparse(url)

    return (
        parsed.scheme in ("http", "https")
        and bool(parsed.netloc)
    )


# ========================================
# ARTICLE CONTENT
# ========================================

def build_article_body(story):

    sections = []

    for item in story.get("content", []):

        if isinstance(item, str):

            sections.append(
                f"<p>{clean(item)}</p>"
            )

        elif isinstance(item, dict):

            heading = item.get("heading", "")

            if heading:

                sections.append(
                    f"<h2>{clean(heading)}</h2>"
                )

            for paragraph in item.get("paragraphs", []):

                sections.append(
                    f"<p>{clean(paragraph)}</p>"
                )

    return "\n".join(sections)


# ========================================
# ARTICLE IMAGE
# ========================================

def build_image(story):

    image = story.get("image")

    if not image:
        return ""

    path = image.get("path", "")

    if not path.startswith("images/"):
        return ""

    if ".." in Path(path).parts:
        return ""

    if not (ROOT / path).is_file():
        return ""

    alt = clean(image.get("alt", ""))
    credit = clean(image.get("credit", ""))

    return f"""
    <figure class="article-image">

        <img src="../{clean(path)}" alt="{alt}">

        <figcaption>{credit}</figcaption>

    </figure>
    """


# ========================================
# REFLECTION
# ========================================

def build_reflection(story):

    reflection = story.get("reflection", "")

    if not reflection:
        return ""

    return f"""
    <aside class="article-reflection">

        <h2>A little hope to take with you</h2>

        <p>{clean(reflection)}</p>

    </aside>
    """


# ========================================
# REFERENCES
# ========================================

def build_sources(story):

    sources = story.get("references", [])

    if not sources and story.get("source_url"):

        sources = [{
            "name": story.get(
                "source_name",
                "Original source"
            ),
            "url": story["source_url"]
        }]

    links = []

    for source in sources:

        url = source.get("url", "")

        if not valid_external_url(url):
            continue

        name = clean(source.get("name", url))

        links.append(
            f'<li><a href="{clean(url)}" '
            f'target="_blank" '
            f'rel="noopener noreferrer">'
            f'{name}</a></li>'
        )

    if not links:
        return ""

    return "<ul>" + "\n".join(links) + "</ul>"


# ========================================
# GENERATE SITEMAP
# ========================================

def generate_sitemap(article_paths):

    sitemap = Element(
        "urlset",
        xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
    )

    pages = [""] + article_paths

    for path in pages:

        entry = SubElement(sitemap, "url")

        location = SubElement(entry, "loc")

        location.text = (
            SITE_URL.rstrip("/") + "/" + path
        )

    output = tostring(
        sitemap,
        encoding="utf-8",
        xml_declaration=True
    )

    (ROOT / "sitemap.xml").write_bytes(output)


# ========================================
# MAIN PUBLISHING ENGINE
# ========================================

def main():

    ARTICLE_FOLDER.mkdir(exist_ok=True)

    data = json.loads(
        DATA_FILE.read_text(encoding="utf-8")
    )

    template = Template(
        TEMPLATE_FILE.read_text(encoding="utf-8")
    )

    generated = []
    used_slugs = set()

    for story in data.get("stories", []):

        # Only generate approved internal articles.

        if not story.get("internal"):
            continue

        if story.get("published") is not True:
            continue

        if not story.get("content"):
            print("Skipped: missing article content")
            continue

        sources_html = build_sources(story)

        if not sources_html:
            print("Skipped: missing valid references")
            continue

        slug = story.get("slug") or slugify(
            story["title"]
        )

        if not re.fullmatch(
            r"[a-z0-9]+(?:-[a-z0-9]+)*", slug
        ):
            raise ValueError(f"Invalid slug: {slug}")

        if slug in used_slugs:
            raise ValueError(f"Duplicate slug: {slug}")

        used_slugs.add(slug)

        article_path = f"articles/{slug}.html"

        html = template.substitute(

            title=clean(story["title"]),

            description=clean(
                story.get("summary", "")
            ),

            collection=clean(
                story.get("collection", "Inspiration")
            ),

            article_body=build_article_body(story),

            image_html=build_image(story),

            reflection_html=build_reflection(story),

            sources_html=sources_html

        )

        output_file = ROOT / article_path

        output_file.write_text(
            html,
            encoding="utf-8"
        )

        generated.append(article_path)

        print(f"Created: {article_path}")

    generate_sitemap(generated)

    print("")
    print(f"Generated {len(generated)} articles.")
    print("Sitemap updated.")
    print("Hopelust publishing complete.")


if __name__ == "__main__":

    main()
