import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import { DOMParser } from "linkedom";
import GitHubSlugger from "github-slugger";
// @ts-expect-error
import MathJax from "mathjax";
await MathJax.init({
  loader: { load: ["input/tex-base", "ui/safe", "output/svg"] },
  svg: { fontCache: "none" },
});
import * as shiki from "shiki";
import html, { HTML } from "radically-straightforward/html";
import css from "radically-straightforward/css";
import { Application } from "./application.mjs";

export type ApplicationCourseAIChatMessageContent = {
  partials: {
    courseAIChatMessageContentProcessor: ({
      courseAIChatMessage,
      mode,
    }: {
      courseAIChatMessage: {
        publicId: string;
        content: string;
      };
      mode?: "normal" | "textContent";
    }) => Promise<HTML>;
  };
};

export default async (application: Application): Promise<void> => {
  application.partials.courseAIChatMessageContentProcessor = async ({
    courseAIChatMessage,
    mode = "normal",
  }) => {
    return await (mode === "normal"
      ? application.database.cacheAsync(
          JSON.stringify({
            version: application.version,
            courseAIChatMessagePublicId: courseAIChatMessage.publicId,
          }),
          courseAIChatMessageContentProcessor,
        )
      : courseAIChatMessageContentProcessor());
    async function courseAIChatMessageContentProcessor() {
      const processedMarkdown = (
        await unified()
          .use(remarkParse)
          .use(remarkGfm, { singleTilde: false })
          .use(remarkMath)
          .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: "" })
          .use(rehypeRaw)
          .use(rehypeStringify)
          .process(courseAIChatMessage.content)
      ).value;
      if (typeof processedMarkdown !== "string") throw new Error();
      const document = new DOMParser()
        .parseFromString(
          html`
            <!doctype html>
            <html>
              <body>
                <div
                  key="courseAIChatMessageContent ${courseAIChatMessage.publicId}"
                  css="${css`
                    h1,
                    h2,
                    h3,
                    h4,
                    h5,
                    h6 {
                      margin: var(--size--1rem) var(--size--0rem)
                        var(--size--0-5rem) var(--size--0rem);
                    }

                    h1 {
                      font-weight: var(--font-weight--600);
                    }

                    h2 {
                      font-style: italic;
                    }

                    h3,
                    h4,
                    h5,
                    h6 {
                      font-size: var(--font-size--0-75rem);
                      line-height: var(--font-size--0-75rem--line-height);
                      font-weight: var(--font-weight--600);
                      color: light-dark(
                        var(--color--slate--4),
                        var(--color--slate--6)
                      );
                    }

                    p + p {
                      margin-top: var(--size--0-5rem);
                    }

                    hr {
                      margin: var(--size--0-5rem) var(--size--0rem);
                      border-bottom: var(--border-width--1px) solid
                        light-dark(
                          var(--color--slate--8),
                          var(--color--slate--2)
                        );
                    }

                    strong {
                      font-weight: var(--font-weight--600);
                    }

                    em {
                      font-style: italic;
                    }

                    u {
                      text-decoration: underline;
                    }

                    code {
                      font-family:
                        "Roboto Mono Variable", var(--font-family--monospace);
                    }

                    ins {
                      color: light-dark(
                        var(--color--green--4),
                        var(--color--green--4)
                      );
                    }

                    del {
                      text-decoration: line-through;
                      color: light-dark(
                        var(--color--red--4),
                        var(--color--red--4)
                      );
                    }

                    sup,
                    sub {
                      font-size: var(--font-size--0-625rem);
                      line-height: var(--font-size--0-625rem--line-height);
                    }

                    sup {
                      vertical-align: var(--size--0-25rem);
                    }

                    sub {
                      vertical-align: var(--size---0-25rem);
                    }

                    ul,
                    ol {
                      margin: var(--size--0-5rem) var(--size--0rem)
                        var(--size--0-5rem) var(--size--1rem);
                    }

                    li + li {
                      margin-top: var(--size--0-5rem);
                    }

                    ul > li {
                      list-style: disc;
                    }

                    ol > li {
                      list-style: decimal;
                    }

                    input {
                      position: absolute;
                      translate: calc(-100% - var(--size--0-25rem)) 20%;
                    }

                    blockquote {
                      color: light-dark(
                        var(--color--slate--4),
                        var(--color--slate--6)
                      );
                      padding-left: calc(
                        var(--size--1rem) - var(--border-width--4px)
                      );
                      border-left: var(--border-width--4px) solid
                        light-dark(
                          var(--color--slate--8),
                          var(--color--slate--2)
                        );
                      margin: var(--size--0-5rem) var(--size--0rem);
                    }

                    table {
                      margin: var(--size--0-5rem) var(--size--0rem);
                      border-collapse: collapse;
                      display: block;
                      overflow: auto hidden;
                    }

                    thead {
                      border-bottom: var(--border-width--2px) solid
                        light-dark(
                          var(--color--slate--8),
                          var(--color--slate--2)
                        );
                    }

                    th,
                    td {
                      padding: var(--size--0-25rem) var(--size--0-5rem);
                      &[align="left"] {
                        text-align: left;
                      }
                      &[align="center"] {
                        text-align: center;
                      }
                      &[align="right"] {
                        text-align: right;
                      }
                    }

                    th {
                      font-weight: var(--font-weight--500);
                    }

                    details {
                      margin: var(--size--0-5rem) var(--size--0rem);
                    }

                    summary {
                      font-weight: var(--font-weight--500);
                      details[open] > & {
                        margin-bottom: var(--size--0-25rem);
                      }
                    }

                    pre {
                      margin: var(--size--0-5rem) var(--size--0rem);
                      overflow: auto hidden;
                    }

                    .shiki {
                      font-size: var(--font-size--0-75rem);
                      line-height: var(--font-size--0-875rem--line-height);
                      padding: var(--size--0-5rem) var(--size--1rem);
                      border-radius: var(--border-radius--0-25rem);
                      &,
                      & span {
                        color: light-dark(
                          var(--shiki-light),
                          var(--shiki-dark)
                        );
                        background-color: light-dark(
                          var(--shiki-light-bg),
                          var(--shiki-dark-bg)
                        );
                      }
                    }

                    & > :first-child {
                      margin-top: var(--size--0rem);
                    }

                    & > :last-child {
                      margin-bottom: var(--size--0rem);
                    }
                  `}"
                >
                  $${processedMarkdown}
                </div>
              </body>
            </html>
          `,
          "text/html",
        )
        .querySelector("div");
      if (
        document.lastElementChild !== null &&
        document.lastElementChild.matches(
          'section[class="footnotes"][data-footnotes=""]',
        ) &&
        document.lastElementChild.children.length === 2 &&
        document.lastElementChild.children[0].matches(
          'h2[id="footnote-label"][class="sr-only"]',
        ) &&
        document.lastElementChild.children[0].textContent === "Footnotes" &&
        document.lastElementChild.children[1].matches("ol")
      ) {
        document.lastElementChild.replaceWith(
          document.lastElementChild.children[1],
        );
        document.lastElementChild.footnotes = true;
      }
      (function sanitize(parent) {
        for (const child of parent.childNodes) {
          if (
            !(
              child.nodeType === child.ELEMENT_NODE ||
              child.nodeType === child.TEXT_NODE
            ) ||
            (child.nodeType === child.ELEMENT_NODE &&
              (!child.matches(
                "h1, h2, h3, h4, h5, h6, p, hr, strong, em, u, a, code, ins, del, sup, sub, br, ul, ol, li, input, blockquote, table, thead, tbody, tr, th, td, details, summary, pre",
              ) ||
                (child.matches("a") &&
                  (typeof child.getAttribute("href") !== "string" ||
                    (() => {
                      try {
                        const url = new URL(
                          child.getAttribute("href"),
                          `https://${application.userConfiguration.hostname}`,
                        );
                        return (
                          url.protocol !== "https:" &&
                          url.protocol !== "http:" &&
                          url.protocol !== "mailto:"
                        );
                      } catch {
                        return true;
                      }
                    })())) ||
                (child.matches("ul, ol") &&
                  [...child.children].some(
                    (element) => !element.matches("li"),
                  )) ||
                (child.matches("li") && !parent.matches("ul, ol")) ||
                (child.matches("input") &&
                  (!(
                    parent.matches("li") ||
                    (parent.matches("p:first-child") &&
                      parent.parentElement.matches("li"))
                  ) ||
                    !child.matches(
                      ':first-child[type="checkbox"][disabled=""]',
                    ))) ||
                (child.matches("table") &&
                  (2 < child.children.length ||
                    [...child.children].some(
                      (element) => !element.matches("thead, tbody"),
                    ))) ||
                (child.matches("thead") &&
                  (!parent.matches("table") ||
                    !child.matches(":first-child") ||
                    1 < child.children.length ||
                    [...child.children].some(
                      (element) => !element.matches("tr"),
                    ))) ||
                (child.matches("tbody") &&
                  (!parent.matches("table") ||
                    !child.matches(":last-child") ||
                    [...child.children].some(
                      (element) => !element.matches("tr"),
                    ))) ||
                (child.matches("tr") &&
                  (!parent.matches("thead, tbody") ||
                    [...child.children].some(
                      (element) =>
                        !element.matches(parent.matches("thead") ? "th" : "td"),
                    ))) ||
                (child.matches("th") &&
                  (!parent.matches("tr") ||
                    !parent.parentElement.matches("thead"))) ||
                (child.matches("td") &&
                  (!parent.matches("tr") ||
                    !parent.parentElement.matches("tbody"))) ||
                (child.matches("summary") &&
                  (!parent.matches("details") ||
                    !child.matches(":first-child")))))
          ) {
            parent.removeChild(child);
            continue;
          }
          if (child.nodeType !== child.ELEMENT_NODE) continue;
          for (const attributeName of child.getAttributeNames())
            if (!(
              (child.matches("a") && attributeName === "href") ||
              (child.matches("code") &&
                attributeName === "class" &&
                child
                  .getAttribute(attributeName)
                  .match(
                    /^(?:language-math math-inline)|(?:language-math math-display)|(?:language-[a-z0-9\-+#]+)$/,
                  )) ||
              (child.matches("input") &&
                (attributeName === "type" ||
                  attributeName === "disabled" ||
                  attributeName === "checked")) ||
              ((child.matches("td") || child.matches("th")) &&
                attributeName === "align" &&
                (child.getAttribute(attributeName) === "left" ||
                  child.getAttribute(attributeName) === "center" ||
                  child.getAttribute(attributeName) === "right")) ||
              attributeName === "id"
            ))
              child.removeAttribute(attributeName);
          sanitize(child);
        }
      })(document);
      for (const element of document.querySelectorAll("a")) {
        const url = new URL(
          element.getAttribute("href"),
          `https://${application.userConfiguration.hostname}`,
        );
        if (
          url.protocol !== "https:" ||
          url.hostname !== application.userConfiguration.hostname ||
          url.pathname.startsWith("/files/")
        )
          element.setAttribute("target", "_blank");
        element.setAttribute("class", "link");
      }
      for (const element of document.querySelectorAll("input"))
        element.setAttribute("class", "input--checkbox");
      if (mode !== "textContent")
        for (const element of document.querySelectorAll("details"))
          if (!element.firstElementChild.matches("summary"))
            element.insertAdjacentHTML(
              "afterbegin",
              html`<summary>See more</summary>`,
            );
      for (const element of document.querySelectorAll("summary")) {
        element.setAttribute(
          "class",
          "button button--rectangle button--transparent",
        );
        element.insertAdjacentHTML(
          "afterbegin",
          html`
            <span
              css="${css`
                display: inline-block;
                transition-property: var(--transition-property--transform);
                transition-duration: var(--transition-duration--150ms);
                transition-timing-function: var(
                  --transition-timing-function--ease-in-out
                );
                details[open] > summary > & {
                  rotate: var(--rotate--90deg);
                }
              `}"
            >
              <i class="bi bi-chevron-right"></i>
            </span>
            <span></span>
          `,
        );
      }
      if (document.lastElementChild?.footnotes === true) {
        const footnotes = document.lastElementChild;
        for (const element of footnotes.querySelectorAll("a:last-child"))
          if (
            typeof element.getAttribute("href") === "string" &&
            element.getAttribute("href").match(/^#fnref-\d+$/) &&
            element.textContent.trim() === "↩"
          ) {
            element.setAttribute(
              "class",
              "button button--square button--transparent",
            );
            element.innerHTML = html`<i class="bi bi-arrow-up"></i>`;
          }
        footnotes.outerHTML = html`
          <div
            css="${css`
              font-size: var(--font-size--0-75rem);
              line-height: var(--font-size--0-75rem--line-height);
              color: light-dark(var(--color--slate--4), var(--color--slate--6));
              padding-top: var(--size--0-5rem);
              border-top: var(--border-width--1px) solid
                light-dark(var(--color--slate--8), var(--color--slate--2));
              margin-top: var(--size--0-5rem);
              & > ol {
                margin-top: var(--size--0rem);
                margin-bottom: var(--size--0rem);
              }
            `}"
          >
            $${footnotes.outerHTML}
          </div>
        `;
      }
      for (const element of document.querySelectorAll("code.language-math")) {
        const svg = MathJax.startup.adaptor.innerHTML(
          await MathJax.tex2svgPromise(element.textContent),
        );
        if (element.parentElement.matches("pre"))
          element.parentElement.outerHTML = html`
            <div
              css="${css`
                text-align: center;
                max-width: 100%;
                max-height: var(--size--32rem);
                margin: var(--size--0-5rem) var(--size--0rem);
                overflow: auto;
              `}"
            >
              $${svg}
            </div>
          `;
        else
          element.outerHTML = html`
            <span
              css="${css`
                display: inline-block;
                max-width: 100%;
                max-height: var(--size--16rem);
                vertical-align: var(--size---0-375rem);
                overflow: auto;
                & > svg {
                  overflow: visible;
                }
              `}"
              >$${svg}</span
            >
          `;
      }
      for (const element of document.querySelectorAll(
        'code[class^="language-"]',
      ))
        try {
          if (!element.parentElement.matches("pre")) throw undefined;
          element.parentElement.insertAdjacentHTML(
            "afterend",
            await shiki.codeToHtml(element.textContent, {
              lang: element.getAttribute("class").slice("language-".length),
              themes: { light: "light-plus", dark: "dark-plus" },
              defaultColor: false,
            }),
          );
          element.parentElement.remove();
        } catch {
          element.removeAttribute("class");
        }
      {
        const githubSlugger = new GitHubSlugger();
        for (const element of document.querySelectorAll("[id]")) {
          const originalId = element.getAttribute("id");
          const newId = `${courseAIChatMessage.publicId}--${githubSlugger.slug(originalId)}`;
          element.setAttribute("id", newId);
          for (const element of document.querySelectorAll(
            `a[href="#${originalId}"]`,
          ))
            element.setAttribute("href", `#${newId}`);
        }
        for (const element of document.querySelectorAll(
          "h1, h2, h3, h4, h5, h6",
        )) {
          const id =
            element.getAttribute("id") ??
            `${courseAIChatMessage.publicId}--${githubSlugger.slug(element.textContent)}`;
          element.setAttribute("id", id);
          element.insertAdjacentHTML(
            "afterbegin",
            html`
              <a
                href="#${id}"
                class="button button--square button--icon button--transparent"
                css="${css`
                  font-size: var(--font-size--1-125rem);
                  color: light-dark(
                    var(--color--slate--5),
                    var(--color--slate--5)
                  );
                  margin-left: var(--size--0rem);
                  display: block;
                  position: absolute;
                  translate: -100%;
                  transition-property:
                    var(--transition-property--opacity),
                    var(--transition-property--colors);
                  transition-duration: var(--transition-duration--150ms);
                  transition-timing-function: var(
                    --transition-timing-function--ease-in-out
                  );
                  &:not(:hover, :focus-within, :active) {
                    background-color: light-dark(
                      var(--color--white),
                      var(--color--black)
                    );
                  }
                  :not(:hover) > & {
                    opacity: var(--opacity--0);
                  }
                `}"
              >
                <i class="bi bi-link"></i>
              </a>
            `,
          );
        }
      }
      for (const element of document.querySelectorAll("a"))
        if (
          element
            .getAttribute("href")
            .startsWith(`https://${application.userConfiguration.hostname}/`)
        )
          element.setAttribute(
            "href",
            element
              .getAttribute("href")
              .slice(
                `https://${application.userConfiguration.hostname}`.length,
              ),
          );
      return mode === "textContent" ? document.textContent : document.outerHTML;
    }
  };
};
