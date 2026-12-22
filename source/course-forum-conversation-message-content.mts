import path from "node:path";
import fs from "node:fs/promises";
import childProcess from "node:child_process";
import util from "node:util";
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
import cryptoRandomString from "crypto-random-string";
import sharp from "sharp";
import * as serverTypes from "radically-straightforward/server";
import sql from "radically-straightforward/sqlite";
import html, { HTML } from "radically-straightforward/html";
import css from "radically-straightforward/css";
import javascript from "radically-straightforward/javascript";
import { dedent as markdown } from "radically-straightforward/utilities";
import * as utilities from "radically-straightforward/utilities";
import natural from "natural";
import { Application } from "./application.mjs";

export type ApplicationCourseForumConversationMessageContent = {
  partials: {
    courseForumConversationMessageContentEditor: ({
      course,
      courseParticipation,
      courseForumConversation,
      courseForumConversationMessage,
      courseForumConversationMessageContent,
    }: {
      course: {
        id: number;
        publicId: string;
        courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages: number;
      };
      courseParticipation: {
        id: number;
        courseParticipationRole:
          | "courseParticipationRoleInstructor"
          | "courseParticipationRoleStudent";
      };
      courseForumConversation?: {
        id: number;
        publicId: string;
        courseForumConversationVisibility:
          | "courseForumConversationVisibilityEveryone"
          | "courseForumConversationVisibilityCourseParticipationRoleInstructorsAndCourseForumConversationParticipations"
          | "courseForumConversationVisibilityCourseForumConversationParticipations";
      };
      courseForumConversationMessage?: {
        publicId: string;
        content: string;
      };
      courseForumConversationMessageContent?: string;
    }) => HTML;
    courseForumConversationMessageContentProcessor: {
      ({
        course,
        courseParticipation,
        courseForumConversation,
        courseForumConversationMessage,
        courseForumConversationMessageContent,
        mode,
      }: {
        course: {
          id: number;
          publicId: string;
          courseState: "courseStateActive" | "courseStateArchived";
        };
        courseParticipation?: {
          id: number;
          publicId: string;
          courseParticipationRole:
            | "courseParticipationRoleInstructor"
            | "courseParticipationRoleStudent";
        };
        courseForumConversation?: {
          publicId: string;
        };
        courseForumConversationMessage?: {
          publicId: string;
          createdByCourseParticipation: number | null;
          updatedAt: string | null;
          content: string;
        };
        courseForumConversationMessageContent?: string;
        mode?:
          | "normal"
          | "preview"
          | "textContent"
          | "programmaticEditingOfcourseForumConversationMessageContent"
          | "emailNotification";
      }): Promise<HTML>;
      ({
        course,
        courseParticipation,
        courseForumConversation,
        courseForumConversationMessage,
        courseForumConversationMessageContent,
        mode,
      }: {
        course: {
          id: number;
          publicId: string;
          courseState: "courseStateActive" | "courseStateArchived";
        };
        courseParticipation?: {
          id: number;
          publicId: string;
          courseParticipationRole:
            | "courseParticipationRoleInstructor"
            | "courseParticipationRoleStudent";
        };
        courseForumConversation?: {
          publicId: string;
        };
        courseForumConversationMessage?: {
          publicId: string;
          createdByCourseParticipation: number | null;
          updatedAt: string | null;
          content: string;
        };
        courseForumConversationMessageContent?: string;
        mode?: "mentions";
      }): Promise<Set<string>>;
    };
  };
};

export default async (application: Application): Promise<void> => {
  application.partials.courseForumConversationMessageContentEditor = ({
    course,
    courseParticipation,
    courseForumConversation,
    courseForumConversationMessage,
    courseForumConversationMessageContent = courseForumConversationMessage?.content ??
      "",
  }) => html`
    <div
      key="courseForumConversationMessageContentEditor"
      class="input--text"
      css="${css`
        padding: var(--size--0rem);
        display: flex;
        flex-direction: column;
      `}"
    >
      <div
        key="courseForumConversationMessageContentEditor--menu"
        css="${css`
          color: light-dark(var(--color--slate--4), var(--color--slate--6));
          padding: var(--size--0-375rem) var(--size--0-5rem);
          border-bottom: var(--border-width--1px) solid
            light-dark(var(--color--slate--8), var(--color--slate--2));
          display: flex;
          justify-content: space-between;
          gap: var(--size--1rem);
        `}"
      >
        <div
          css="${css`
            display: flex;
            gap: var(--size--0-5rem);
          `}"
        >
          <button
            type="button"
            class="button button--square button--icon button--transparent"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
              this.onclick = () => {
                const element = this.closest(
                  '[key~="courseForumConversationMessageContentEditor"]',
                ).querySelector(
                  '[key~="courseForumConversationMessageContentEditor--textarea"]',
                );
                element.focus();
                const previousSelectionStart = element.selectionStart;
                if (element.selectionStart === element.selectionEnd) {
                  document.execCommand("insertText", false, "**BOLD**");
                  element.selectionStart = previousSelectionStart + "**".length;
                  element.selectionEnd =
                    previousSelectionStart + "**BOLD".length;
                } else {
                  const selection = element.value.substring(
                    element.selectionStart,
                    element.selectionEnd,
                  );
                  document.execCommand(
                    "insertText",
                    false,
                    \`**\${selection}**\`,
                  );
                  element.selectionStart = previousSelectionStart + "**".length;
                  element.selectionEnd =
                    previousSelectionStart + \`**\${selection}\`.length;
                }
              };
            `}"
          >
            <i class="bi bi-type-bold"></i>
          </button>
          <div type="popover">Bold</div>
          <button
            type="button"
            class="button button--square button--icon button--transparent"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
              this.onclick = () => {
                const element = this.closest(
                  '[key~="courseForumConversationMessageContentEditor"]',
                ).querySelector(
                  '[key~="courseForumConversationMessageContentEditor--textarea"]',
                );
                element.focus();
                const previousSelectionStart = element.selectionStart;
                if (element.selectionStart === element.selectionEnd) {
                  document.execCommand(
                    "insertText",
                    false,
                    "[LINK DESCRIPTION](https://example.com)",
                  );
                  element.selectionStart = previousSelectionStart + "[".length;
                  element.selectionEnd =
                    previousSelectionStart + "[LINK DESCRIPTION".length;
                } else {
                  const selection = element.value.substring(
                    element.selectionStart,
                    element.selectionEnd,
                  );
                  if (
                    (() => {
                      try {
                        new URL(selection);
                        return true;
                      } catch {
                        return false;
                      }
                    })()
                  ) {
                    document.execCommand(
                      "insertText",
                      false,
                      \`[LINK DESCRIPTION](\${selection})\`,
                    );
                    element.selectionStart =
                      previousSelectionStart + "[".length;
                    element.selectionEnd =
                      previousSelectionStart + "[LINK DESCRIPTION".length;
                  } else {
                    document.execCommand(
                      "insertText",
                      false,
                      \`[\${selection}](https://example.com)\`,
                    );
                    element.selectionStart =
                      previousSelectionStart + \`[\${selection}](\`.length;
                    element.selectionEnd =
                      previousSelectionStart +
                      \`[\${selection}](https://example.com\`.length;
                  }
                }
              };
            `}"
          >
            <i class="bi bi-link"></i>
          </button>
          <div type="popover">Link</div>
          $${!(
            Boolean(
              course.courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages,
            ) === false &&
            courseParticipation.courseParticipationRole ===
              "courseParticipationRoleStudent"
          )
            ? html`
                <div
                  type="form"
                  method="POST"
                  action="/courses/${course.publicId}/messages/attachments"
                  enctype="multipart/form-data"
                  css="${css` display: flex; `}"
                  javascript="${javascript`
                    const popover = radicallyStraightforward.popover({
                      element: this.querySelector("label"),
                      target:
                        this.querySelector("label").nextElementSibling
                          .nextElementSibling,
                      trigger: "none",
                    });
                    this.oninput = utilities.throttle(async () => {
                      popover.showPopover();
                      const responseText = await (
                        await fetch(this.getAttribute("action"), {
                          method: this.getAttribute("method"),
                          headers: { "CSRF-Protection": "true" },
                          body: radicallyStraightforward.serialize(this),
                        })
                      ).text();
                      const element = this.closest(
                        '[key~="courseForumConversationMessageContentEditor"]',
                      ).querySelector(
                        '[key~="courseForumConversationMessageContentEditor--textarea"]',
                      );
                      element.focus();
                      element.selectionStart = element.selectionEnd;
                      document.execCommand(
                        "insertText",
                        false,
                        (0 < element.selectionStart &&
                        !element.value[element.selectionStart - 1].match(/\\s/)
                          ? " "
                          : "") +
                          responseText +
                          " ",
                      );
                      popover.hidePopover();
                    });
                  `}"
                >
                  <label
                    class="button button--square button--icon button--transparent"
                    javascript="${javascript`
                      radicallyStraightforward.popover({ element: this });
                    `}"
                  >
                    <i class="bi bi-paperclip"></i>
                    <input type="file" name="attachments[]" multiple hidden />
                  </label>
                  <div type="popover">Attachment</div>
                  <div type="popover">
                    <div
                      css="${css`
                        color: light-dark(
                          var(--color--slate--4),
                          var(--color--slate--6)
                        );
                        animation: var(--animation--pulse);
                      `}"
                    >
                      <i class="bi bi-three-dots"></i>
                    </div>
                  </div>
                </div>
              `
            : html``}
          <button
            type="button"
            class="button button--square button--icon button--transparent"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
              this.onclick = () => {
                const element = this.closest(
                  '[key~="courseForumConversationMessageContentEditor"]',
                ).querySelector(
                  '[key~="courseForumConversationMessageContentEditor--textarea"]',
                );
                element.focus();
                element.selectionEnd = element.selectionStart;
                const previousSelectionStart = element.selectionStart;
                document.execCommand(
                  "insertText",
                  false,
                  "\\n\\n<poll>\\n\\n- [ ] OPTION 1\\n- [ ] OPTION 2\\n- [ ] ...\\n\\n</poll>\\n\\n",
                );
                element.selectionStart =
                  previousSelectionStart + "\\n\\n<poll>\\n\\n- [ ] ".length;
                element.selectionEnd =
                  previousSelectionStart +
                  "\\n\\n<poll>\\n\\n- [ ] OPTION 1".length;
              };
            `}"
          >
            <i class="bi bi-card-checklist"></i>
          </button>
          <div type="popover">Poll</div>
          <button
            type="button"
            class="button button--square button--icon button--transparent"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
              this.onclick = () => {
                const element = this.closest(
                  '[key~="courseForumConversationMessageContentEditor"]',
                ).querySelector(
                  '[key~="courseForumConversationMessageContentEditor--textarea"]',
                );
                element.focus();
                const previousSelectionStart = element.selectionStart;
                if (element.selectionStart === element.selectionEnd) {
                  document.execCommand(
                    "insertText",
                    false,
                    "\\n\\n$$\\nLATEX\\n$$\\n\\n",
                  );
                  element.selectionStart =
                    previousSelectionStart + "\\n\\n$$\\n".length;
                  element.selectionEnd =
                    previousSelectionStart + "\\n\\n$$\\nLATEX".length;
                } else {
                  const selection = element.value.substring(
                    element.selectionStart,
                    element.selectionEnd,
                  );
                  document.execCommand(
                    "insertText",
                    false,
                    \`\\n\\n$$\\n\${selection}\\n$$\\n\\n\`,
                  );
                  element.selectionStart =
                    previousSelectionStart + \`\\n\\n$$\\n\`.length;
                  element.selectionEnd =
                    previousSelectionStart +
                    \`\\n\\n$$\\n\${selection}\`.length;
                }
              };
            `}"
          >
            <i class="bi bi-calculator"></i>
          </button>
          <div type="popover">Mathematics</div>
          <button
            type="button"
            class="button button--square button--icon button--transparent"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
              this.onclick = () => {
                const element = this.closest(
                  '[key~="courseForumConversationMessageContentEditor"]',
                ).querySelector(
                  '[key~="courseForumConversationMessageContentEditor--textarea"]',
                );
                element.focus();
                const previousSelectionStart = element.selectionStart;
                if (element.selectionStart === element.selectionEnd) {
                  document.execCommand(
                    "insertText",
                    false,
                    "\\n\\n\`\`\`LANGUAGE\\nCODE\\n\`\`\`\\n\\n",
                  );
                  element.selectionStart =
                    previousSelectionStart + "\\n\\n\`\`\`".length;
                  element.selectionEnd =
                    previousSelectionStart + "\\n\\n\`\`\`LANGUAGE".length;
                } else {
                  const selection = element.value.substring(
                    element.selectionStart,
                    element.selectionEnd,
                  );
                  document.execCommand(
                    "insertText",
                    false,
                    \`\\n\\n\\\`\\\`\\\`LANGUAGE\\n\${selection}\\n\\\`\\\`\\\`\\n\\n\`,
                  );
                  element.selectionStart =
                    previousSelectionStart + \`\\n\\n\\\`\\\`\\\`\`.length;
                  element.selectionEnd =
                    previousSelectionStart +
                    \`\\n\\n\\\`\\\`\\\`LANGUAGE\`.length;
                }
              };
            `}"
          >
            <i class="bi bi-code"></i>
          </button>
          <div type="popover">Code</div>
          <button
            type="button"
            class="button button--square button--icon button--transparent"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
              radicallyStraightforward.popover({
                element: this,
                target: this.nextElementSibling.nextElementSibling,
                trigger: "click",
                remainOpenWhileFocused: true,
                placement: "top-start",
                onshow: () => {
                  this.nextElementSibling.nextElementSibling
                    .querySelector(
                      '[key~="courseForumConversationMessageContentEditor--mention--input"]',
                    )
                    .focus();
                  this.nextElementSibling.nextElementSibling
                    .querySelector(
                      '[key~="courseForumConversationMessageContentEditor--mention--input"]',
                    )
                    .select();
                },
              });
            `}"
          >
            <i class="bi bi-at"></i>
          </button>
          <div type="popover">Mention</div>
          <div
            key="courseForumConversationMessageContentEditor--mention"
            type="popover"
            css="${css`
              display: flex;
              flex-direction: column;
              gap: var(--size--0-5rem);
            `}"
          >
            <button
              type="button"
              class="button button--rectangle button--transparent button--dropdown-menu"
              javascript="${javascript`
                this.onclick = () => {
                  const element = this.closest(
                    '[key~="courseForumConversationMessageContentEditor"]',
                  ).querySelector(
                    '[key~="courseForumConversationMessageContentEditor--textarea"]',
                  );
                  element.click();
                  element.focus();
                  element.selectionEnd = element.selectionStart;
                  document.execCommand(
                    "insertText",
                    false,
                    \`\${0 < element.selectionStart && !element.value[element.selectionStart - 1].match(/\\s/) ? " " : ""}@everyone \`,
                  );
                };
              `}"
            >
              Everyone
            </button>
            <button
              type="button"
              class="button button--rectangle button--transparent button--dropdown-menu"
              javascript="${javascript`
                this.onclick = () => {
                  const element = this.closest(
                    '[key~="courseForumConversationMessageContentEditor"]',
                  ).querySelector(
                    '[key~="courseForumConversationMessageContentEditor--textarea"]',
                  );
                  element.click();
                  element.focus();
                  element.selectionEnd = element.selectionStart;
                  document.execCommand(
                    "insertText",
                    false,
                    \`\${0 < element.selectionStart && !element.value[element.selectionStart - 1].match(/\\s/) ? " " : ""}@instructors \`,
                  );
                };
              `}"
            >
              Instructors
            </button>
            <button
              type="button"
              class="button button--rectangle button--transparent button--dropdown-menu"
              javascript="${javascript`
                this.onclick = () => {
                  const element = this.closest(
                    '[key~="courseForumConversationMessageContentEditor"]',
                  ).querySelector(
                    '[key~="courseForumConversationMessageContentEditor--textarea"]',
                  );
                  element.click();
                  element.focus();
                  element.selectionEnd = element.selectionStart;
                  document.execCommand(
                    "insertText",
                    false,
                    \`\${0 < element.selectionStart && !element.value[element.selectionStart - 1].match(/\\s/) ? " " : ""}@students \`,
                  );
                };
              `}"
            >
              Students
            </button>
            <hr class="separator" />
            <input
              key="courseForumConversationMessageContentEditor--mention--input"
              type="text"
              placeholder="Search…"
              maxlength="3000"
              class="input--text"
              javascript="${javascript`
                this.isModified = false;
                this.onkeyup = utilities.throttle(() => {
                  const search = new Set(
                    utilities
                      .tokenize(this.value)
                      .map((tokenWithPosition) => tokenWithPosition.token),
                  );
                  for (const element of this.closest(
                    '[key~="courseForumConversationMessageContentEditor--mention"]',
                  ).querySelector(
                    '[key~="courseForumConversationMessageContentEditor--mention--courseParticipations"]',
                  ).children) {
                    const nameElement = element.querySelector(
                      '[key~="courseForumConversationMessageContentEditor--mention--courseParticipation--name"]',
                    );
                    nameElement.innerHTML = utilities.highlight(
                      html\`\${nameElement.name}\`,
                      search,
                      { prefix: true },
                    );
                    nameElement.morph =
                      nameElement.querySelector("span") === null;
                    element.hidden =
                      0 < search.size &&
                      nameElement.querySelector("span") === null;
                  }
                });
              `}"
            />
            <div
              key="courseForumConversationMessageContentEditor--mention--courseParticipations"
              css="${css`
                height: var(--size--7rem);
                padding: var(--size--0-25rem) var(--size--0-5rem);
                margin: var(--size---0-25rem) var(--size---0-5rem);
                overflow: auto;
                display: flex;
                flex-direction: column;
                gap: var(--size--0-5rem);
              `}"
            >
              $${application.database
                .all<{
                  publicId: string;
                  user: number;
                  courseParticipationRole:
                    | "courseParticipationRoleInstructor"
                    | "courseParticipationRoleStudent";
                }>(sql`
                  select
                    "courseParticipations"."publicId" as "publicId",
                    "courseParticipations"."user" as "user",
                    "courseParticipations"."courseParticipationRole" as "courseParticipationRole"
                  from
                    "courseParticipations"
                    join "users" on "courseParticipations"."user" = "users"."id"
                  where
                    "courseParticipations"."course" = ${course.id}
                    and "courseParticipations"."id" != ${courseParticipation.id} ${courseForumConversation ===
                    undefined
                      ? sql``
                      : courseForumConversation.courseForumConversationVisibility ===
                          "courseForumConversationVisibilityEveryone"
                        ? sql``
                        : courseForumConversation.courseForumConversationVisibility ===
                            "courseForumConversationVisibilityCourseParticipationRoleInstructorsAndCourseForumConversationParticipations"
                          ? sql`
                              and (
                                "courseParticipations"."courseParticipationRole" = 'courseParticipationRoleInstructor'
                                or (
                                  select
                                    true
                                  from
                                    "courseForumConversationParticipations"
                                  where
                                    "courseForumConversationParticipations"."courseForumConversation" = ${courseForumConversation.id}
                                    and "courseParticipations"."id" = "courseForumConversationParticipations"."courseParticipation"
                                )
                              )
                            `
                          : courseForumConversation.courseForumConversationVisibility ===
                              "courseForumConversationVisibilityCourseForumConversationParticipations"
                            ? sql`
                                and (
                                  select
                                    true
                                  from
                                    "courseForumConversationParticipations"
                                  where
                                    "courseForumConversationParticipations"."courseForumConversation" = ${courseForumConversation.id}
                                    and "courseParticipations"."id" = "courseForumConversationParticipations"."courseParticipation"
                                )
                              `
                            : (() => {
                                throw new Error();
                              })()}
                  order by
                    "courseParticipations"."courseParticipationRole" = 'courseParticipationRoleInstructor' desc,
                    "users"."name" asc;
                `)
                .map((courseParticipation) => {
                  const courseParticipationUser = application.database.get<{
                    id: number;
                    publicId: string;
                    name: string;
                    avatarColor:
                      | "red"
                      | "orange"
                      | "amber"
                      | "yellow"
                      | "lime"
                      | "green"
                      | "emerald"
                      | "teal"
                      | "cyan"
                      | "sky"
                      | "blue"
                      | "indigo"
                      | "violet"
                      | "purple"
                      | "fuchsia"
                      | "pink"
                      | "rose";
                    avatarImage: string | null;
                  }>(sql`
                    select
                      "id",
                      "publicId",
                      "name",
                      "avatarColor",
                      "avatarImage"
                    from
                      "users"
                    where
                      "id" = ${courseParticipation.user};
                  `);
                  if (courseParticipationUser === undefined) throw new Error();
                  return html`
                    <button
                      type="button"
                      class="button button--rectangle button--transparent button--dropdown-menu"
                      css="${css`
                        display: flex;
                        gap: var(--size--0-5rem);
                      `}"
                      javascript="${javascript`
                        this.onclick = () => {
                          const element = this.closest(
                            '[key~="courseForumConversationMessageContentEditor"]',
                          ).querySelector(
                            '[key~="courseForumConversationMessageContentEditor--textarea"]',
                          );
                          element.click();
                          element.focus();
                          element.selectionEnd = element.selectionStart;
                          document.execCommand(
                            "insertText",
                            false,
                            \`\${0 < element.selectionStart && !element.value[element.selectionStart - 1].match(/\\s/) ? " " : ""}@\${${courseParticipationUser.name
                              .toLowerCase()
                              .replaceAll(
                                /[^a-z\-]/g,
                                "-",
                              )}}--\${${courseParticipation.publicId}} \`,
                          );
                        };
                      `}"
                    >
                      $${application.partials.userAvatar({
                        user: courseParticipationUser,
                      })}
                      <div css="${css` margin-top: var(--size--0-125rem); `}">
                        <span
                          key="courseForumConversationMessageContentEditor--mention--courseParticipation--name"
                          javascript="${javascript`
                            this.name = ${courseParticipationUser.name};
                          `}"
                          >${courseParticipationUser.name}</span
                        >$${courseParticipation.courseParticipationRole ===
                        "courseParticipationRoleInstructor"
                          ? html`<span
                              css="${css`
                                font-size: var(--font-size--0-75rem);
                                line-height: var(
                                  --font-size--0-75rem--line-height
                                );
                                color: light-dark(
                                  var(--color--slate--4),
                                  var(--color--slate--6)
                                );
                              `}"
                            >
                              (instructor)</span
                            >`
                          : html``}
                      </div>
                    </button>
                  `;
                })}
            </div>
          </div>
          <button
            type="button"
            class="button button--square button--icon button--transparent"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
              radicallyStraightforward.popover({
                element: this,
                target: this.nextElementSibling.nextElementSibling,
                trigger: "click",
                remainOpenWhileFocused: true,
                placement: "top-start",
                onshow: () => {
                  this.nextElementSibling.nextElementSibling
                    .querySelector(
                      '[key~="courseForumConversationMessageContentEditor--reference--input"]',
                    )
                    .focus();
                  this.nextElementSibling.nextElementSibling
                    .querySelector(
                      '[key~="courseForumConversationMessageContentEditor--reference--input"]',
                    )
                    .select();
                },
              });
            `}"
          >
            <i class="bi bi-hash"></i>
          </button>
          <div type="popover">Reference</div>
          <div
            key="courseForumConversationMessageContentEditor--reference"
            type="popover"
            css="${css`
              display: flex;
              flex-direction: column;
              gap: var(--size--0-5rem);
            `}"
          >
            <input
              key="courseForumConversationMessageContentEditor--reference--input"
              type="text"
              placeholder="Search…"
              maxlength="3000"
              class="input--text"
              javascript="${javascript`
                this.isModified = false;
                this.onkeyup = utilities.throttle(() => {
                  const search = new Set(
                    utilities
                      .tokenize(this.value)
                      .map((tokenWithPosition) => tokenWithPosition.token),
                  );
                  for (const element of this.closest(
                    '[key~="courseForumConversationMessageContentEditor--reference"]',
                  ).querySelector(
                    '[key~="courseForumConversationMessageContentEditor--reference--courseForumConversations"]',
                  ).children) {
                    const titleElement = element.querySelector(
                      '[key~="courseForumConversationMessageContentEditor--reference--courseForumConversation--title"]',
                    );
                    titleElement.innerHTML = utilities.highlight(
                      html\`\${titleElement.title}\`,
                      search,
                      { prefix: true },
                    );
                    titleElement.morph =
                      titleElement.querySelector("span") === null;
                    element.hidden =
                      0 < search.size &&
                      titleElement.querySelector("span") === null;
                  }
                });
              `}"
            />
            <div
              key="courseForumConversationMessageContentEditor--reference--courseForumConversations"
              css="${css`
                height: var(--size--15rem);
                padding: var(--size--0-25rem) var(--size--0-5rem);
                margin: var(--size---0-25rem) var(--size---0-5rem);
                overflow: auto;
                display: flex;
                flex-direction: column;
                gap: var(--size--0-5rem);
              `}"
            >
              $${application.database
                .all<{
                  publicId: string;
                  title: string;
                }>(sql`
                  select
                    "publicId",
                    "title"
                  from
                    "courseForumConversations"
                  where
                    "course" = ${course.id}
                    and (
                      "courseForumConversationVisibility" = 'courseForumConversationVisibilityEveryone'
                      ${courseParticipation.courseParticipationRole ===
                      "courseParticipationRoleInstructor"
                        ? sql`
                            or "courseForumConversationVisibility" = 'courseForumConversationVisibilityCourseParticipationRoleInstructorsAndCourseForumConversationParticipations'
                          `
                        : sql``}
                      or (
                        select
                          true
                        from
                          "courseForumConversationParticipations"
                        where
                          "courseForumConversations"."id" = "courseForumConversationParticipations"."courseForumConversation"
                          and "courseForumConversationParticipations"."courseParticipation" = ${courseParticipation.id}
                      )
                    )
                  order by
                    "id" desc;
                `)
                .map(
                  (courseForumConversation) => html`
                    <button
                      type="button"
                      class="button button--rectangle button--transparent button--dropdown-menu"
                      javascript="${javascript`
                        this.onclick = () => {
                          const element = this.closest(
                            '[key~="courseForumConversationMessageContentEditor"]',
                          ).querySelector(
                            '[key~="courseForumConversationMessageContentEditor--textarea"]',
                          );
                          element.click();
                          element.focus();
                          element.selectionEnd = element.selectionStart;
                          document.execCommand(
                            "insertText",
                            false,
                            \`\${0 < element.selectionStart && !element.value[element.selectionStart - 1].match(/\\s/) ? " " : ""}#\${${courseForumConversation.publicId}} \`,
                          );
                        };
                      `}"
                    >
                      <span
                        css="${css`
                          font-size: var(--font-size--0-75rem);
                          line-height: var(--font-size--0-75rem--line-height);
                          font-weight: var(--font-weight--500);
                          color: light-dark(
                            var(--color--slate--6),
                            var(--color--slate--4)
                          );
                        `}"
                        >#${courseForumConversation.publicId}</span
                      >
                      <span
                        key="courseForumConversationMessageContentEditor--reference--courseForumConversation--title"
                        javascript="${javascript`
                          this.title = ${courseForumConversation.title};
                        `}"
                        >${courseForumConversation.title}</span
                      >
                    </button>
                  `,
                )}
            </div>
          </div>
        </div>
        <div
          css="${css`
            display: flex;
            gap: var(--size--0-5rem);
          `}"
        >
          <label
            javascript="${javascript`
              this.oninput = () => {
                if (this.querySelector("input").checked)
                  this.querySelector("div").classList.add("button--blue");
                else this.querySelector("div").classList.remove("button--blue");
              };
              this.oninput();
            `}"
          >
            <input
              key="courseForumConversationMessageContentEditor--richTextClipboard"
              type="checkbox"
              hidden
            />
            <div
              class="button button--square button--icon button--transparent"
              css="${css` border: none; `}"
              javascript="${javascript`
                radicallyStraightforward.popover({ element: this });
              `}"
            >
              <i class="bi bi-clipboard-data"></i>
            </div>
            <div type="popover">
              Rich-text clipboard
              <span
                css="${css`
                  font-size: var(--font-size--0-75rem);
                  line-height: var(--font-size--0-75rem--line-height);
                  color: light-dark(
                    var(--color--slate--4),
                    var(--color--slate--6)
                  );
                `}"
                >(Enable this option to paste spreadsheets, formatted web pages,
                and so forth.)</span
              >
            </div>
          </label>
          <button
            key="courseForumConversationMessageContentEditor--preview--button"
            type="button"
            class="button button--square button--icon button--transparent"
            css="${css` border: none; `}"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
              this.onclick = async () => {
                if (
                  this.closest(
                    '[key~="courseForumConversationMessageContentEditor"]',
                  ).getAttribute("state") === null
                )
                  try {
                    if (
                      !radicallyStraightforward.validate(
                        this.closest(
                          '[key~="courseForumConversationMessageContentEditor"]',
                        ).querySelector(
                          '[key~="courseForumConversationMessageContentEditor--textarea"]',
                        ),
                      )
                    )
                      return;
                    this.closest(
                      '[key~="courseForumConversationMessageContentEditor"]',
                    ).setAttribute("state", "loading");
                    this.updateClass();
                    this.abortController = new AbortController();
                    radicallyStraightforward.mount(
                      this.closest(
                        '[key~="courseForumConversationMessageContentEditor"]',
                      ).querySelector(
                        '[key~="courseForumConversationMessageContentEditor--preview"]',
                      ).firstElementChild,
                      await (
                        await fetch(
                          ${`/courses/${course.publicId}${courseForumConversation !== undefined ? `/forum/${courseForumConversation.publicId}` : ""}/messages${courseForumConversationMessage !== undefined ? `/${courseForumConversationMessage.publicId}` : ""}/preview`},
                          {
                            method: "POST",
                            headers: { "CSRF-Protection": "true" },
                            body: new URLSearchParams(
                              radicallyStraightforward.serialize(
                                this.closest(
                                  '[key~="courseForumConversationMessageContentEditor"]',
                                ).querySelector(
                                  '[key~="courseForumConversationMessageContentEditor--textarea"]',
                                ),
                              ),
                            ),
                            signal: this.abortController.signal,
                          },
                        )
                      ).text(),
                    );
                    this.closest(
                      '[key~="courseForumConversationMessageContentEditor"]',
                    ).setAttribute("state", "preview");
                  } catch (error) {
                    if (error.name !== "AbortError") throw error;
                  }
                else {
                  this.abortController.abort();
                  this.closest(
                    '[key~="courseForumConversationMessageContentEditor"]',
                  ).removeAttribute("state");
                  this.updateClass();
                }
              };
              this.updateClass = () => {
                if (
                  typeof this.closest(
                    '[key~="courseForumConversationMessageContentEditor"]',
                  ).getAttribute("state") === "string"
                )
                  this.classList.add("button--blue");
                else this.classList.remove("button--blue");
              };
              this.updateClass();
            `}"
          >
            <i class="bi bi-eyeglasses"></i>
          </button>
          <div type="popover">Preview</div>
          <a
            href="/courses/${course.publicId}/help/message-formatting"
            target="_blank"
            class="button button--square button--icon button--transparent"
            javascript="${javascript`
              radicallyStraightforward.popover({ element: this });
            `}"
          >
            <i class="bi bi-question-circle"></i>
          </a>
          <div type="popover">Help</div>
        </div>
      </div>
      <div
        key="courseForumConversationMessageContentEditor--main"
        css="${css`
          display: flex;
          justify-content: center;
          align-items: center;
          & > * {
            flex: 1;
            padding: var(--size--0-25rem) var(--size--0-5rem);
          }
        `}"
      >
        <!-- prettier-ignore -->
        <textarea
          key="courseForumConversationMessageContentEditor--textarea"
          name="content"
          required
          css="${css`
                font-family:
                  "Roboto Mono Variable", var(--font-family--monospace);
                height: var(--size--11rem);
                border-bottom-left-radius: var(--border-radius--0-25rem);
                border-bottom-right-radius: var(--border-radius--0-25rem);
                transition-property: var(--transition-property--colors);
                transition-duration: var(--transition-duration--150ms);
                transition-timing-function: var(
                  --transition-timing-function--ease-in-out
                );
                &[state~="dragging"] {
                  background-color: light-dark(
                    var(--color--blue--8),
                    var(--color--blue--2)
                  );
                }
                [key~="courseForumConversationMessageContentEditor"][state] & {
                  display: none;
                }
              `}"
          javascript="${javascript`
                const mayAttachFileOrImagesTocourseForumConversationMessageContent =
                  ${!(
                    Boolean(
                      course.courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages,
                    ) === false &&
                    courseParticipation.courseParticipationRole ===
                      "courseParticipationRoleStudent"
                  )};
                this.onpaste = async (event) => {
                  if (
                    mayAttachFileOrImagesTocourseForumConversationMessageContent &&
                    0 < event.clipboardData.files.length
                  ) {
                    event.preventDefault();
                    this.closest(
                      '[key~="courseForumConversationMessageContentEditor"]',
                    ).querySelector('[name="attachments[]"]').files =
                      event.clipboardData.files;
                    this.closest(
                      '[key~="courseForumConversationMessageContentEditor"]',
                    )
                      .querySelector('[name="attachments[]"]')
                      .dispatchEvent(new Event("input", { bubbles: true }));
                    return;
                  }
                  if (
                    this.closest(
                      '[key~="courseForumConversationMessageContentEditor"]',
                    ).querySelector(
                      '[key~="courseForumConversationMessageContentEditor--richTextClipboard"]',
                    ).checked &&
                    event.clipboardData.types.includes("text/html")
                  ) {
                    event.preventDefault();
                    document.execCommand(
                      "insertText",
                      false,
                      (
                        await unified()
                          .use(rehypeParse, { fragment: true })
                          .use(rehypeRemark, { document: false })
                          .use(remarkGfm, { singleTilde: false })
                          .use(remarkMath)
                          .use(remarkStringify)
                          .process(event.clipboardData.getData("text/html"))
                      ).value,
                    );
                    return;
                  }
                };
                if (
                  mayAttachFileOrImagesTocourseForumConversationMessageContent
                ) {
                  this.ondragenter = (event) => {
                    if (!event.dataTransfer.types.includes("Files")) return;
                    event.preventDefault();
                    radicallyStraightforward.stateAdd(this, "dragging");
                  };
                  this.ondragleave = (event) => {
                    if (!event.dataTransfer.types.includes("Files")) return;
                    event.preventDefault();
                    radicallyStraightforward.stateRemove(this, "dragging");
                  };
                  this.ondragover = (event) => {
                    if (!event.dataTransfer.types.includes("Files")) return;
                    event.preventDefault();
                  };
                  this.ondrop = (event) => {
                    if (event.dataTransfer.files.length === 0) return;
                    event.preventDefault();
                    radicallyStraightforward.stateRemove(this, "dragging");
                    this.closest(
                      '[key~="courseForumConversationMessageContentEditor"]',
                    ).querySelector('[name="attachments[]"]').files =
                      event.dataTransfer.files;
                    this.closest(
                      '[key~="courseForumConversationMessageContentEditor"]',
                    )
                      .querySelector('[name="attachments[]"]')
                      .dispatchEvent(new Event("input", { bubbles: true }));
                  };
                }
              `}"
        >${courseForumConversationMessageContent}</textarea>
        <div
          key="courseForumConversationMessageContentEditor--loading"
          css="${css`
            font-size: var(--size--3rem);
            color: light-dark(var(--color--slate--4), var(--color--slate--6));
            height: var(--size--11rem);
            display: flex;
            justify-content: center;
            align-items: center;
            animation: var(--animation--pulse);
            [key~="courseForumConversationMessageContentEditor"]:not(
                [state~="loading"]
              )
              & {
              display: none;
            }
          `}"
        >
          <i class="bi bi-three-dots"></i>
        </div>
        <div
          key="courseForumConversationMessageContentEditor--preview"
          css="${css`
            min-width: var(--size--0rem);
            [key~="courseForumConversationMessageContentEditor"]:not(
                [state~="preview"]
              )
              & {
              display: none;
            }
          `}"
        >
          <div></div>
        </div>
      </div>
    </div>
  `;

  application.webServer?.push({
    method: "POST",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/messages/attachments$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        { attachments: serverTypes.RequestBodyFile[] },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.course.courseState !== "courseStateActive" ||
        request.state.courseParticipation === undefined ||
        (Boolean(
          request.state.course
            .courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages,
        ) === false &&
          request.state.courseParticipation.courseParticipationRole ===
            "courseParticipationRoleStudent")
      )
        return;
      request.body.attachments ??= [];
      if (
        !Array.isArray(request.body.attachments) ||
        request.body.attachments.some((attachment) => attachment.file !== true)
      )
        throw "validation";
      const markdown = new Array<string>();
      for (const attachment of request.body.attachments) {
        const relativePath = `files/${cryptoRandomString({
          length: 20,
          characters: "abcdefghijklmnopqrstuvwxyz0123456789",
        })}/${path.basename(attachment.path)}`;
        const absolutePath = path.join(
          application.userConfiguration.dataDirectory,
          relativePath,
        );
        await fs.mkdir(path.dirname(absolutePath), { recursive: true });
        await fs.copyFile(attachment.path, absolutePath);
        try {
          if (
            attachment.mimeType === "image/jpeg" ||
            attachment.mimeType === "image/png" ||
            attachment.mimeType === "image/gif"
          ) {
            const image = sharp(absolutePath, { autoOrient: true });
            const metadata = await image.metadata();
            if (
              attachment.mimeType === "image/gif" &&
              typeof metadata.width === "number" &&
              0 < metadata.width &&
              typeof metadata.height === "number" &&
              0 < metadata.height &&
              typeof metadata.pages === "number" &&
              1 < metadata.pages
            ) {
              const ratio = Math.min(
                1280 /* var(--size--80rem) */ / metadata.width,
                1,
              );
              const width = Math.floor((metadata.width * ratio) / 2) * 2;
              const height = Math.floor((metadata.height * ratio) / 2) * 2;
              await util.promisify(childProcess.execFile)(
                path.join(import.meta.dirname, "../node_modules/.bin/ffmpeg"),
                [
                  "-i",
                  absolutePath,
                  "-movflags",
                  "faststart",
                  "-pix_fmt",
                  "yuv420p",
                  "-vf",
                  `scale=${width}:${height}`,
                  `${absolutePath}.mp4`,
                ],
              );
              markdown.push(
                `[<video src="/${relativePath}.mp4" width="${Math.floor(width / 2)}" height="${Math.floor(height / 2)}"></video>](/${relativePath})`,
              );
              continue;
            }
            const thumbnail = await image
              .resize({
                width: 1280 /* var(--size--80rem) */,
                withoutEnlargement: true,
              })
              .toFile(`${absolutePath}.webp`);
            markdown.push(
              `[<img src="/${relativePath}.webp" width="${Math.floor(thumbnail.width / 2)}" height="${Math.floor(thumbnail.height / 2)}" />](/${relativePath})`,
            );
            continue;
          } else if (attachment.mimeType === "video/mp4") {
            const { width, height } = (
              await util
                .promisify(childProcess.execFile)(
                  path.join(import.meta.dirname, "../node_modules/.bin/ffmpeg"),
                  ["-i", absolutePath],
                )
                .catch((error) => error)
            ).stderr.match(
              /Video:.*?, (?<width>[0-9]+)x(?<height>[0-9]+),/,
            )!.groups!;
            markdown.push(
              `<video src="/${relativePath}" width="${Number(width) / 2}" height="${Number(height) / 2}"></video>`,
            );
            continue;
          } else if (
            attachment.mimeType === "audio/mpeg" ||
            attachment.mimeType === "audio/x-wav"
          ) {
            markdown.push(`<audio src="/${relativePath}"></audio>`);
            continue;
          }
        } catch (error) {
          request.log("ERROR", String(error));
        }
        markdown.push(`[Attachment](/${relativePath})`);
      }
      response.send(markdown.join("\n\n"));
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)(?:/forum/(?<courseForumConversationPublicId>[0-9]+))?/messages(?:/(?<courseForumConversationMessagePublicId>[0-9]+))?/preview$",
    ),
    handler: async (
      request: serverTypes.Request<
        {
          courseForumConversationPublicId: string;
          courseForumConversationMessagePublicId: string;
        },
        {},
        {},
        { content: string },
        Application["types"]["states"]["CourseForumConversationMessage"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.course.courseState !== "courseStateActive" ||
        request.state.courseParticipation === undefined ||
        (typeof request.pathname.courseForumConversationPublicId === "string" &&
          request.state.courseForumConversation === undefined) ||
        (typeof request.pathname.courseForumConversationMessagePublicId ===
          "string" &&
          request.state.courseForumConversationMessage === undefined)
      )
        return;
      if (
        typeof request.body.content !== "string" ||
        request.body.content.trim() === ""
      )
        throw "validation";
      response.send(
        await application.partials.courseForumConversationMessageContentProcessor(
          {
            course: request.state.course,
            courseParticipation: request.state.courseParticipation,
            courseForumConversation: request.state.courseForumConversation,
            courseForumConversationMessage:
              request.state.courseForumConversationMessage,
            courseForumConversationMessageContent: request.body.content,
            mode: "preview",
          },
        ),
      );
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/help/message-formatting$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        { content: string },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.course.courseState !== "courseStateActive" ||
        request.state.courseParticipation === undefined
      )
        return;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html` <title>Message formatting · Help · Courselore</title> `,
          body: html`
            <div
              css="${css`
                display: flex;
                flex-direction: column;
                gap: var(--size--0-5rem);
              `}"
              javascript="${javascript` this.isModified = false; `}"
            >
              <div
                css="${css`
                  font-size: var(--font-size--1rem);
                  line-height: var(--font-size--1rem--line-height);
                  font-weight: var(--font-weight--800);
                `}"
              >
                Help · Message formatting
              </div>
              $${await application.partials.courseForumConversationMessageContentProcessor(
                {
                  course: request.state.course,
                  courseParticipation: request.state.courseParticipation,
                  courseForumConversationMessageContent: markdown`
                    <table>
                    <thead>
                    <tr>
                    <th>You write…</th>
                    <th>…and it shows up as</th>
                    </tr>
                    </thead>
                    <tbody>
                    <tr>
                    <td>

                    ~~~
                    **Bold**
                    ~~~

                    </td>
                    <td>

                    **Bold**

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    _Italics_
                    ~~~

                    </td>
                    <td>

                    _Italics_

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    <u>Underline</u>
                    ~~~

                    </td>
                    <td>

                    <u>Underline</u>

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    [Link](https://courselore.org)
                    ~~~

                    </td>
                    <td>

                    [Link](https://courselore.org)

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    $E=mc^2$
                    ~~~

                    </td>
                    <td>

                    $E=mc^2$ ([Mathematics support](https://docs.mathjax.org/en/latest/input/tex/macros/index.html))

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    \`Code\`
                    ~~~

                    </td>
                    <td>

                    \`Code\`

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    <ins>Insertion</ins>
                    ~~~

                    </td>
                    <td>

                    <ins>Insertion</ins>

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    ~~Deletion~~
                    ~~~

                    </td>
                    <td>

                    ~~Deletion~~

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    <sup>Superscript</sup>
                    ~~~

                    </td>
                    <td>

                    <sup>Superscript</sup>

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    <sub>Subscript</sub>
                    ~~~

                    </td>
                    <td>

                    <sub>Subscript</sub>

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    # Heading level 1
                    ~~~

                    </td>
                    <td>

                    # Heading level 1

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    ## Heading level 2
                    ~~~

                    </td>
                    <td>

                    ## Heading level 2

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    ### Heading level 3
                    ~~~

                    </td>
                    <td>

                    ### Heading level 3

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    #### Heading level 4
                    ~~~

                    </td>
                    <td>

                    #### Heading level 4

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    ##### Heading level 5
                    ~~~

                    </td>
                    <td>

                    ##### Heading level 5

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    ###### Heading level 6
                    ~~~

                    </td>
                    <td>

                    ###### Heading level 6

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    An example of a

                    ---

                    separator
                    ~~~

                    </td>
                    <td>

                    An example of a

                    ---

                    separator

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    - An
                    - example
                    - of
                    - an
                    - unordered
                    - list
                    ~~~

                    </td>
                    <td>

                    - An
                    - example
                    - of
                    - an
                    - unordered
                    - list

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    1. An
                    2. example
                    3. of
                    4. an
                    5. ordered
                    6. list
                    ~~~

                    </td>
                    <td>

                    1. An
                    2. example
                    3. of
                    4. an
                    5. ordered
                    6. list

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    - [ ] An
                    - [ ] example
                    - [x] of
                    - [ ] a
                    - [x] tasklist
                    ~~~

                    </td>
                    <td>

                    - [ ] An
                    - [ ] example
                    - [x] of
                    - [ ] a
                    - [x] tasklist

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    > An example of a blockquote.
                    ~~~

                    </td>
                    <td>

                    > An example of a blockquote.

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    | An  | example | of  |
                    | --- | ------- | --- |
                    | a   | table   |     |
                    ~~~

                    </td>
                    <td>

                    | An  | example | of  |
                    | --- | ------- | --- |
                    | a   | table   |     |

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    <details>
                    <summary>
                    An example of concealed content
                    </summary>

                    See more content here.

                    </details>
                    ~~~

                    </td>
                    <td>

                    <details>
                    <summary>
                    An example of concealed content
                    </summary>

                    See more content here.

                    </details>

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    An example of a footnote[^1].

                    [^1]: This is the content of a footnote.
                    ~~~

                    </td>
                    <td>

                    An example of a footnote[^1].

                    [^1]: This is the content of a footnote.

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    $$
                    L = \\frac{1}{2} \\rho v^2 S C_L
                    $$
                    ~~~

                    </td>
                    <td>

                    $$
                    L = \\frac{1}{2} \\rho v^2 S C_L
                    $$

                    ([Mathematics support](https://docs.mathjax.org/en/latest/input/tex/macros/index.html))

                    </td>
                    </tr>
                    <tr>
                    <td>

                    ~~~
                    \`\`\`javascript
                    const hello = "world";
                    \`\`\`
                    ~~~

                    </td>
                    <td>

                    ~~~javascript
                    const hello = "world";
                    ~~~

                    ([Syntax highlighting support](https://shiki.style/languages))

                    </td>
                    </tr>
                    </tbody>
                    </table>
                  `,
                  mode: "preview",
                },
              )}
              $${await application.partials.courseForumConversationMessageContentProcessor(
                {
                  course: request.state.course,
                  courseParticipation: request.state.courseParticipation,
                  courseForumConversationMessageContent: markdown`
                    ***

                    You may also use the buttons on the message content editor to ${!(
                      Boolean(
                        request.state.course
                          .courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages,
                      ) === false &&
                      request.state.courseParticipation
                        .courseParticipationRole ===
                        "courseParticipationRoleStudent"
                    )
                      ? "attach files/images/videos/audios, "
                      : ""}create polls, \`@mention\` other course participants, \`#refer\` to other conversations and messages, and preview the message before sending it.

                    **Try it**
                  `,
                  mode: "preview",
                },
              )}
              $${application.partials.courseForumConversationMessageContentEditor(
                {
                  course: request.state.course,
                  courseParticipation: request.state.courseParticipation,
                },
              )}
            </div>
          `,
        }),
      );
    },
  });

  application.partials.courseForumConversationMessageContentProcessor = async ({
    course,
    courseParticipation,
    courseForumConversation,
    courseForumConversationMessage,
    courseForumConversationMessageContent = courseForumConversationMessage?.content ??
      (() => {
        throw new Error();
      })(),
    mode = "normal",
  }) => {
    return await (mode === "normal"
      ? application.database.cacheAsync(
          JSON.stringify({
            version: application.version,
            coursePublicId: course.publicId,
            courseParticipationPublicId: courseParticipation?.publicId,
            courseForumConversationPublicId: courseForumConversation?.publicId,
            courseForumConversationMessagePublicId:
              courseForumConversationMessage?.publicId,
            courseForumConversationMessageUpdatedAt:
              courseForumConversationMessage?.updatedAt,
          }),
          courseForumConversationMessageContentProcessor,
        )
      : courseForumConversationMessageContentProcessor());
    async function courseForumConversationMessageContentProcessor() {
      const mentions = new Set<string>();
      const processedMarkdown = (
        await unified()
          .use(remarkParse)
          .use(remarkGfm, { singleTilde: false })
          .use(remarkMath)
          .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: "" })
          .use(rehypeRaw)
          .use(() => (node: any): void => {
            addPosition(node, false);
            function addPosition(node: any, topLevel: boolean): void {
              if (typeof node.properties === "object") {
                if (
                  ((mode === "normal" && topLevel) ||
                    mode ===
                      "programmaticEditingOfcourseForumConversationMessageContent") &&
                  typeof node.position?.start?.offset === "number" &&
                  typeof node.position?.end?.offset === "number"
                )
                  node.properties.dataPosition = JSON.stringify({
                    start: node.position.start.offset,
                    end: node.position.end.offset,
                  });
                else delete node.properties.dataPosition;
              }
              if (Array.isArray(node.children))
                for (const child of node.children)
                  addPosition(child, node.type === "root");
            }
          })
          .use(rehypeStringify)
          .process(courseForumConversationMessageContent)
      ).value;
      if (typeof processedMarkdown !== "string") throw new Error();
      const document = new DOMParser()
        .parseFromString(
          html`
            <!doctype html>
            <html>
              <body>
                <div
                  key="courseForumConversationMessageContent ${courseForumConversationMessage?.publicId ??
                  ""}"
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

                    img,
                    video,
                    audio {
                      background-color: light-dark(
                        var(--color--white),
                        var(--color--white)
                      );
                      max-width: 100%;
                      height: auto;
                      border-radius: var(--border-radius--0-25rem);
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
                "h1, h2, h3, h4, h5, h6, p, hr, strong, em, u, a, code, ins, del, sup, sub, br, img, video, audio, ul, ol, li, input, poll, votes, blockquote, table, thead, tbody, tr, th, td, details, summary, pre",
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
                (child.matches("img, video, audio") &&
                  (typeof child.getAttribute("src") !== "string" ||
                    (() => {
                      try {
                        const url = new URL(
                          child.getAttribute("src"),
                          `https://${application.userConfiguration.hostname}`,
                        );
                        return !(
                          url.protocol === "https:" || url.protocol === "http:"
                        );
                      } catch {
                        return true;
                      }
                    })())) ||
                (child.matches("img, video") &&
                  ((typeof child.getAttribute("width") === "string" &&
                    !child.getAttribute("width").match(/^\d+$/)) ||
                    (typeof child.getAttribute("height") === "string" &&
                      !child.getAttribute("height").match(/^\d+$/)))) ||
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
                (child.matches("poll") &&
                  (child.children.length !== 1 ||
                    !child.children[0].matches("ul") ||
                    ![...child.children[0].children].every(
                      (element) =>
                        element.querySelectorAll("input").length === 1 &&
                        element.querySelector("input:checked") === null &&
                        element.querySelectorAll("votes").length <= 1,
                    ) ||
                    ![...child.querySelectorAll("votes")].every(
                      (votesElement) => {
                        try {
                          const votes = JSON.parse(votesElement.textContent);
                          return (
                            Array.isArray(votes) &&
                            votes.every(
                              (vote) =>
                                typeof vote === "string" && vote.match(/^\d+$/),
                            )
                          );
                        } catch {
                          return false;
                        }
                      },
                    ) ||
                    child.querySelector("poll") !== null)) ||
                (child.matches("votes") && child.closest("poll") === null) ||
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
              attributeName === "data-position" ||
              (child.matches("a") && attributeName === "href") ||
              (child.matches("code") &&
                attributeName === "class" &&
                child
                  .getAttribute(attributeName)
                  .match(
                    /^(?:language-math math-inline)|(?:language-math math-display)|(?:language-[a-z0-9\-+#]+)$/,
                  )) ||
              (child.matches("img, video, audio") && attributeName === "src") ||
              (child.matches("img, video") &&
                (attributeName === "width" || attributeName === "height")) ||
              (child.matches("img") && attributeName === "alt") ||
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
      if (mode !== "emailNotification")
        for (const element of document.querySelectorAll("a")) {
          const url = new URL(
            element.getAttribute("href"),
            `https://${application.userConfiguration.hostname}/courses/${course.publicId}${courseForumConversation !== undefined ? `/forum/${courseForumConversation.publicId}` : ""}`,
          );
          if (
            url.protocol !== "https:" ||
            url.hostname !== application.userConfiguration.hostname ||
            url.pathname.startsWith("/files/")
          )
            element.setAttribute("target", "_blank");
          element.setAttribute("class", "link");
        }
      for (const element of document.querySelectorAll("img, video, audio")) {
        const url = new URL(
          element.getAttribute("src"),
          `https://${application.userConfiguration.hostname}`,
        );
        if (mode === "emailNotification") {
          element.setAttribute("src", url.href);
          continue;
        }
        if (url.hostname !== application.userConfiguration.hostname)
          element.setAttribute(
            "src",
            `https://${application.userConfiguration.hostname}/_proxy?${new URLSearchParams({ destination: url.href }).toString()}`,
          );
      }
      if (mode !== "emailNotification")
        for (const element of document.querySelectorAll("img"))
          element.setAttribute("loading", "lazy");
      for (const element of document.querySelectorAll("video"))
        if (mode === "emailNotification")
          element.outerHTML = html`<a
            href="https://${application.userConfiguration
              .hostname}/courses/${course.publicId}/forum/${courseForumConversation!
              .publicId}?${new URLSearchParams({
              message: courseForumConversationMessage!.publicId,
            }).toString()}"
            >[Video]</a
          >`;
        else if (element.parentElement.matches("a")) {
          element.setAttribute("autoplay", "");
          element.setAttribute("disablepictureinpicture", "");
          element.setAttribute("disableremoteplayback", "");
          element.setAttribute("loop", "");
          element.setAttribute("muted", "");
          element.setAttribute("playsinline", "");
        } else {
          element.setAttribute("controls", "");
          element.setAttribute("preload", "metadata");
        }
      for (const element of document.querySelectorAll("audio"))
        if (mode === "emailNotification")
          element.outerHTML = html`<a
            href="https://${application.userConfiguration
              .hostname}/courses/${course.publicId}/forum/${courseForumConversation!
              .publicId}?${new URLSearchParams({
              message: courseForumConversationMessage!.publicId,
            }).toString()}"
            >[Audio]</a
          >`;
        else {
          element.setAttribute("controls", "");
          element.setAttribute("preload", "metadata");
        }
      if (mode !== "emailNotification")
        for (const element of document.querySelectorAll("input"))
          element.setAttribute("class", "input--checkbox");
      for (const [elementIndex, element] of [
        ...document.querySelectorAll("poll"),
      ].entries()) {
        if (mode === "emailNotification") {
          element.outerHTML = html`
            <div>
              <a
                href="https://${application.userConfiguration
                  .hostname}/courses/${course.publicId}/forum/${courseForumConversation!
                  .publicId}?${new URLSearchParams({
                  message: courseForumConversationMessage!.publicId,
                }).toString()}"
                >[Poll]</a
              >
            </div>
          `;
          continue;
        }
        let votesCount = 0;
        for (const [pollOptionIndex, pollOption] of [
          ...element.children[0].children,
        ].entries()) {
          const votesElement = pollOption.querySelector("votes");
          if (
            mode !==
            "programmaticEditingOfcourseForumConversationMessageContent"
          )
            votesElement?.remove();
          pollOption.votes =
            votesElement === null ? [] : JSON.parse(votesElement.textContent);
          votesCount += pollOption.votes.length;
          pollOption
            .querySelector("input")
            .setAttribute(
              "name",
              "courseForumConversationMessageContentPollOptions[]",
            );
          pollOption
            .querySelector("input")
            .setAttribute("value", pollOptionIndex);
          pollOption.querySelector("input").setAttribute("required", "");
          if (
            courseParticipation !== undefined &&
            pollOption.votes.includes(courseParticipation.publicId)
          )
            pollOption.querySelector("input").setAttribute("checked", "");
          if (mode === "normal" && course.courseState === "courseStateActive") {
            pollOption.innerHTML = html`
              <label
                class="button button--rectangle button--transparent"
                css="${css`
                  padding-left: var(--size--1-5rem);
                  margin-left: var(--size---1-5rem);
                  display: block;
                `}"
              >
                $${pollOption.innerHTML}
              </label>
            `;
            pollOption.querySelector("input").removeAttribute("disabled");
          }
        }
        if (
          mode !== "textContent" &&
          ((courseParticipation !== undefined &&
            (courseParticipation.courseParticipationRole ===
              "courseParticipationRoleInstructor" ||
              courseParticipation.id ===
                courseForumConversationMessage?.createdByCourseParticipation)) ||
            element.querySelector("input:checked") !== null ||
            course.courseState === "courseStateArchived")
        )
          for (const pollOption of element.children[0].children)
            pollOption.insertAdjacentHTML(
              "beforeend",
              html`
                <details
                  css="${pollOption.votes.length === 0
                    ? css` margin: var(--size--0rem); `
                    : css`
                        margin: var(--size--0-25rem) var(--size--0rem)
                          var(--size--0rem) var(--size--0rem);
                      `}"
                >
                  <summary
                    css="${css`
                      font-size: var(--font-size--0-75rem);
                      line-height: var(--font-size--0-75rem--line-height);
                      position: relative;
                    `}"
                  >
                    $${0 < pollOption.votes.length
                      ? html`
                          <div
                            style="width: ${String(
                              Math.round(
                                (pollOption.votes.length / votesCount) * 100,
                              ),
                            )}%;"
                            css="${css`
                              background-color: light-dark(
                                var(--color--blue--5),
                                var(--color--blue--5)
                              );
                              height: var(--border-width--4px);
                              border-radius: var(--border-radius--round);
                              position: absolute;
                              top: var(--size--0rem);
                            `}"
                          ></div>
                        `
                      : html``}
                    ${String(pollOption.votes.length)}
                    vote${pollOption.votes.length !== 1 ? "s" : ""}
                  </summary>
                  <div
                    css="${css`
                      display: flex;
                      flex-direction: column;
                      gap: var(--size--0-5rem);
                    `}"
                  >
                    $${pollOption.votes.map(
                      (voteCourseParticipationPublicId: string) => {
                        const courseForumConversationMessageContentPollOptionVoteCourseParticipation =
                          application.database.get<{
                            user: number;
                            courseParticipationRole:
                              | "courseParticipationRoleInstructor"
                              | "courseParticipationRoleStudent";
                          }>(sql`
                            select
                              "user",
                              "courseParticipationRole"
                            from
                              "courseParticipations"
                            where
                              "publicId" = ${voteCourseParticipationPublicId}
                              and "course" = ${course.id};
                          `);
                        const courseForumConversationMessageContentPollOptionVoteUser =
                          courseForumConversationMessageContentPollOptionVoteCourseParticipation !==
                          undefined
                            ? application.database.get<{
                                id: number;
                                publicId: string;
                                name: string;
                                avatarColor:
                                  | "red"
                                  | "orange"
                                  | "amber"
                                  | "yellow"
                                  | "lime"
                                  | "green"
                                  | "emerald"
                                  | "teal"
                                  | "cyan"
                                  | "sky"
                                  | "blue"
                                  | "indigo"
                                  | "violet"
                                  | "purple"
                                  | "fuchsia"
                                  | "pink"
                                  | "rose";
                                avatarImage: string | null;
                              }>(sql`
                                select
                                  "id",
                                  "publicId",
                                  "name",
                                  "avatarColor",
                                  "avatarImage"
                                from
                                  "users"
                                where
                                  "id" = ${courseForumConversationMessageContentPollOptionVoteCourseParticipation.user};
                              `)
                            : undefined;
                        return html`
                          <div
                            css="${css`
                              display: flex;
                              gap: var(--size--0-5rem);
                            `}"
                          >
                            $${application.partials.userAvatar({
                              user:
                                courseForumConversationMessageContentPollOptionVoteUser ??
                                "courseParticipationDeleted",
                            })}
                            <div
                              css="${css` margin-top: var(--size--0-125rem); `}"
                            >
                              ${courseForumConversationMessageContentPollOptionVoteUser?.name ??
                              "Deleted course participant"}$${courseForumConversationMessageContentPollOptionVoteCourseParticipation?.courseParticipationRole ===
                              "courseParticipationRoleInstructor"
                                ? html`<span
                                    css="${css`
                                      font-size: var(--font-size--0-75rem);
                                      line-height: var(
                                        --font-size--0-75rem--line-height
                                      );
                                      color: light-dark(
                                        var(--color--slate--4),
                                        var(--color--slate--6)
                                      );
                                    `}"
                                  >
                                    (instructor)</span
                                  >`
                                : html``}
                            </div>
                          </div>
                        `;
                      },
                    )}
                  </div>
                </details>
              `,
            );
        if (mode === "normal" && course.courseState === "courseStateActive")
          element.insertAdjacentHTML(
            "beforeend",
            html`
              <div
                css="${css`
                  font-size: var(--font-size--0-75rem);
                  line-height: var(--font-size--0-75rem--line-height);
                  font-weight: var(--font-weight--600);
                  color: light-dark(
                    var(--color--slate--4),
                    var(--color--slate--6)
                  );
                  margin: var(--size--0-5rem) var(--size--0rem);
                `}"
              >
                <button
                  type="submit"
                  class="button button--rectangle button--transparent"
                >
                  ${element.querySelector("input:checked") === null
                    ? "Vote"
                    : "Update vote"}
                </button>
              </div>
            `,
          );
        element.outerHTML = html`
          <div
            type="form poll"
            method="PATCH"
            action="/courses/${course.publicId}${courseForumConversation !==
            undefined
              ? `/forum/${courseForumConversation.publicId}`
              : ""}${courseForumConversationMessage !== undefined
              ? `/messages/${courseForumConversationMessage.publicId}`
              : ""}/polls/${String(elementIndex)}"
          >
            $${element.innerHTML}
          </div>
        `;
      }
      if (mode !== "textContent")
        for (const element of document.querySelectorAll("details"))
          if (!element.firstElementChild.matches("summary"))
            element.insertAdjacentHTML(
              "afterbegin",
              html`<summary>See more</summary>`,
            );
      if (mode !== "emailNotification")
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
      if (mode !== "emailNotification")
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
                color: light-dark(
                  var(--color--slate--4),
                  var(--color--slate--6)
                );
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
        if (mode === "emailNotification") {
          if (element.parentElement.matches("pre"))
            element.parentElement.outerHTML = html`
              <div>
                <a
                  href="https://${application.userConfiguration
                    .hostname}/courses/${course.publicId}/forum/${courseForumConversation!
                    .publicId}${new URLSearchParams({
                    message: courseForumConversationMessage!.publicId,
                  }).toString()}"
                  >[Mathematics]</a
                >
              </div>
            `;
          else
            element.outerHTML = html`<a
              href="https://${application.userConfiguration
                .hostname}/courses/${course.publicId}/forum/${courseForumConversation!
                .publicId}${new URLSearchParams({
                message: courseForumConversationMessage!.publicId,
              }).toString()}"
              >[mathematics]</a
            >`;
          continue;
        }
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
              ...(mode === "emailNotification"
                ? { theme: "light-plus" }
                : {
                    themes: { light: "light-plus", dark: "dark-plus" },
                    defaultColor: false,
                  }),
            }),
          );
          if (
            typeof element.parentElement.getAttribute("data-position") ===
            "string"
          )
            element.parentElement.nextElementSibling.setAttribute(
              "data-position",
              element.parentElement.getAttribute("data-position"),
            );
          element.parentElement.remove();
        } catch {
          element.removeAttribute("class");
        }
      if (mode !== "emailNotification") {
        const githubSlugger = new GitHubSlugger();
        for (const element of document.querySelectorAll("[id]")) {
          const originalId = element.getAttribute("id");
          const newId = `${courseForumConversationMessage?.publicId ?? "new-message"}--${githubSlugger.slug(originalId)}`;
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
            `${courseForumConversationMessage?.publicId ?? "new-message"}--${githubSlugger.slug(element.textContent)}`;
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
      (function mentionsAndReferences(parent) {
        let previousElementSibling;
        for (const child of parent.childNodes) {
          if (child.nodeType === child.ELEMENT_NODE) {
            if (!child.matches("a, code, svg")) mentionsAndReferences(child);
            previousElementSibling = child;
            continue;
          }
          const childTextContentWithMentionsAndReferences =
            html`${child.textContent}`
              .replaceAll(
                /(?<=^|\s)@[a-z\-]+--(?<courseParticipationPublicId>\d+)/g,
                (match, courseParticipationPublicId) => {
                  const mentionCourseParticipation = application.database.get<{
                    id: number;
                    user: number;
                    courseParticipationRole:
                      | "courseParticipationRoleInstructor"
                      | "courseParticipationRoleStudent";
                  }>(sql`
                    select
                      "id",
                      "user",
                      "courseParticipationRole"
                    from
                      "courseParticipations"
                    where
                      "publicId" = ${courseParticipationPublicId}
                      and "course" = ${course.id};
                  `);
                  if (mentionCourseParticipation === undefined) return match;
                  const mentionUser = application.database.get<{
                    name: string;
                  }>(sql`
                    select
                      "name"
                    from
                      "users"
                    where
                      "id" = ${mentionCourseParticipation.user};
                  `);
                  if (mentionUser === undefined) throw new Error();
                  mentions.add(courseParticipationPublicId);
                  return html`<strong
                    $${courseParticipation !== undefined &&
                    courseParticipation.id === mentionCourseParticipation.id
                      ? html`class="highlight"`
                      : html``}
                    >@${mentionUser.name}${mentionCourseParticipation.courseParticipationRole ===
                    "courseParticipationRoleInstructor"
                      ? " (instructor)"
                      : ""}</strong
                  >`;
                },
              )
              .replaceAll(
                /(?<=^|\s)@(?<mention>everyone|instructors|students)(?![A-Za-z0-9\-])/g,
                (match, mention) => {
                  mentions.add(mention);
                  return html`<strong>${match}</strong>`;
                },
              )
              .replaceAll(
                /(?<=^|\s)#(?<courseForumConversationPublicId>\d+)(?:\/(?<courseForumConversationMessagePublicId>\d+))?/g,
                (
                  match,
                  courseForumConversationPublicId,
                  courseForumConversationMessagePublicId,
                ) => {
                  const mentioncourseForumConversation =
                    application.database.get<{
                      id: number;
                      publicId: string;
                    }>(sql`
                      select
                        "id",
                        "publicId"
                      from
                        "courseForumConversations"
                      where
                        "publicId" = ${courseForumConversationPublicId}
                        and "course" = ${course.id}
                        and (
                          "courseForumConversationVisibility" = 'courseForumConversationVisibilityEveryone'
                          ${courseParticipation !== undefined &&
                          courseParticipation.courseParticipationRole ===
                            "courseParticipationRoleInstructor"
                            ? sql`
                                or "courseForumConversationVisibility" = 'courseForumConversationVisibilityCourseParticipationRoleInstructorsAndCourseForumConversationParticipations'
                              `
                            : sql``}
                          ${courseParticipation !== undefined
                            ? sql`
                                or (
                                  select
                                    true
                                  from
                                    "courseForumConversationParticipations"
                                  where
                                    "courseForumConversations"."id" = "courseForumConversationParticipations"."courseForumConversation"
                                    and "courseForumConversationParticipations"."courseParticipation" = ${courseParticipation.id}
                                )
                              `
                            : sql``}
                        );
                    `);
                  if (mentioncourseForumConversation === undefined)
                    return match;
                  if (courseForumConversationMessagePublicId === undefined)
                    return html`
                      <a
                        href="/courses/${course.publicId}/forum/${mentioncourseForumConversation.publicId}"
                        class="link"
                        >${match}</a
                      >
                    `;
                  const mentioncourseForumConversationMessage =
                    application.database.get<{ publicId: string }>(sql`
                      select
                        "publicId"
                      from
                        "courseForumConversationMessages"
                      where
                        "publicId" = ${courseForumConversationMessagePublicId}
                        and "courseForumConversation" = ${mentioncourseForumConversation.id} ${courseParticipation ===
                          undefined ||
                        courseParticipation.courseParticipationRole ===
                          "courseParticipationRoleStudent"
                          ? sql`
                              and "courseForumConversationMessageVisibility" = 'courseForumConversationMessageVisibilityEveryone'
                            `
                          : sql``};
                    `);
                  if (mentioncourseForumConversationMessage === undefined)
                    return match;
                  return html`
                    <a
                      href="/courses/${course.publicId}/forum/${mentioncourseForumConversation.publicId}?${new URLSearchParams(
                        {
                          message:
                            mentioncourseForumConversationMessage.publicId,
                        },
                      ).toString()}"
                      class="link"
                      >${match}</a
                    >
                  `;
                },
              );
          parent.removeChild(child);
          if (previousElementSibling === undefined)
            parent.insertAdjacentHTML(
              "afterbegin",
              childTextContentWithMentionsAndReferences,
            );
          else
            previousElementSibling.insertAdjacentHTML(
              "afterend",
              childTextContentWithMentionsAndReferences,
            );
        }
      })(document);
      for (const element of document.querySelectorAll("a")) {
        if (element.getAttribute("href") !== element.textContent) continue;
        const match = element
          .getAttribute("href")
          .match(
            new RegExp(
              `^https://${RegExp.escape(application.userConfiguration.hostname)}/courses/${course.publicId}/(?:forum|conversations)/(?<courseForumConversationPublicId>\\d+)(?:\\?message=(?<courseForumConversationMessagePublicId>\\d+))?$`,
            ),
          );
        if (match === null) continue;
        const mentioncourseForumConversation = application.database.get<{
          id: number;
          publicId: string;
        }>(sql`
          select
            "id",
            "publicId"
          from
            "courseForumConversations"
          where
            "publicId" = ${match.groups.courseForumConversationPublicId}
            and "course" = ${course.id}
            and (
              "courseForumConversationVisibility" = 'courseForumConversationVisibilityEveryone'
              ${courseParticipation !== undefined &&
              courseParticipation.courseParticipationRole ===
                "courseParticipationRoleInstructor"
                ? sql`
                    or "courseForumConversationVisibility" = 'courseForumConversationVisibilityCourseParticipationRoleInstructorsAndCourseForumConversationParticipations'
                  `
                : sql``}
              ${courseParticipation !== undefined
                ? sql`
                    or (
                      select
                        true
                      from
                        "courseForumConversationParticipations"
                      where
                        "courseForumConversations"."id" = "courseForumConversationParticipations"."courseForumConversation"
                        and "courseForumConversationParticipations"."courseParticipation" = ${courseParticipation.id}
                    )
                  `
                : sql``}
            );
        `);
        if (mentioncourseForumConversation === undefined) continue;
        if (match.groups.courseForumConversationMessagePublicId === undefined) {
          element.textContent = `#${mentioncourseForumConversation.publicId}`;
          continue;
        }
        const mentioncourseForumConversationMessage = application.database.get<{
          publicId: string;
        }>(sql`
          select
            "publicId"
          from
            "courseForumConversationMessages"
          where
            "publicId" = ${match.groups.courseForumConversationMessagePublicId}
            and "courseForumConversation" = ${mentioncourseForumConversation.id} ${courseParticipation ===
              undefined ||
            courseParticipation.courseParticipationRole ===
              "courseParticipationRoleStudent"
              ? sql`
                  and "courseForumConversationMessageVisibility" = 'courseForumConversationMessageVisibilityEveryone'
                `
              : sql``};
        `);
        if (mentioncourseForumConversationMessage === undefined) continue;
        element.textContent = `#${mentioncourseForumConversation.publicId}/${mentioncourseForumConversationMessage.publicId}`;
      }
      for (const element of document.querySelectorAll("a"))
        if (mode === "emailNotification")
          element.setAttribute(
            "href",
            new URL(
              element.getAttribute("href"),
              `https://${application.userConfiguration.hostname}/courses/${course.publicId}${courseForumConversation !== undefined ? `/forum/${courseForumConversation.publicId}` : ""}`,
            ).href,
          );
        else if (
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
      return mode === "textContent"
        ? document.textContent
        : mode === "emailNotification"
          ? document.innerHTML
          : mode === "mentions"
            ? mentions
            : document.outerHTML;
    }
  };

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/forum/(?<courseForumConversationPublicId>[0-9]+)/messages/(?<courseForumConversationMessagePublicId>[0-9]+)/polls/(?<courseForumConversationMessageContentPollIndex>[0-9]+)$",
    ),
    handler: async (
      request: serverTypes.Request<
        { courseForumConversationMessageContentPollIndex: string },
        {},
        {},
        { courseForumConversationMessageContentPollOptions: string[] },
        Application["types"]["states"]["CourseForumConversationMessage"]
      >,
      response,
    ) => {
      if (
        typeof request.pathname
          .courseForumConversationMessageContentPollIndex !== "string" ||
        request.state.course === undefined ||
        request.state.course.courseState !== "courseStateActive" ||
        request.state.courseParticipation === undefined ||
        request.state.courseForumConversation === undefined ||
        request.state.courseForumConversationMessage === undefined
      )
        return;
      request.body.courseForumConversationMessageContentPollOptions ??= [];
      if (
        !Array.isArray(
          request.body.courseForumConversationMessageContentPollOptions,
        ) ||
        request.body.courseForumConversationMessageContentPollOptions.length ===
          0 ||
        request.body.courseForumConversationMessageContentPollOptions.some(
          (courseForumConversationMessageContentPollOption) =>
            typeof courseForumConversationMessageContentPollOption !==
              "string" ||
            !courseForumConversationMessageContentPollOption.match(/^[0-9]+$/),
        )
      )
        throw "validation";
      const document = new DOMParser()
        .parseFromString(
          html`
            <!doctype html>
            <html>
              <body>
                $${await application.partials.courseForumConversationMessageContentProcessor(
                  {
                    course: request.state.course,
                    courseParticipation: request.state.courseParticipation,
                    courseForumConversation:
                      request.state.courseForumConversation,
                    courseForumConversationMessage:
                      request.state.courseForumConversationMessage,
                    mode: "programmaticEditingOfcourseForumConversationMessageContent",
                  },
                )}
              </body>
            </html>
          `,
          "text/html",
        )
        .querySelector("div");
      for (const [
        courseForumConversationMessageContentPollOptionIndex,
        courseForumConversationMessageContentPollOption,
      ] of [
        ...(
          document
            .querySelectorAll('[type~="poll"]')
            [
              Number(
                request.pathname.courseForumConversationMessageContentPollIndex,
              )
            ]?.querySelectorAll(":scope > ul > li") ?? []
        ).entries(),
      ].reverse()) {
        const votesElement =
          courseForumConversationMessageContentPollOption.querySelector(
            "votes",
          );
        const votes = new Set(
          votesElement !== null
            ? JSON.parse(votesElement.textContent)
            : undefined,
        );
        if (
          request.body.courseForumConversationMessageContentPollOptions.includes(
            String(courseForumConversationMessageContentPollOptionIndex),
          )
        )
          votes.add(request.state.courseParticipation.publicId);
        else votes.delete(request.state.courseParticipation.publicId);
        const position =
          votesElement !== null
            ? JSON.parse(votesElement.getAttribute("data-position"))
            : (() => {
                const position = JSON.parse(
                  courseForumConversationMessageContentPollOption.getAttribute(
                    "data-position",
                  ),
                );
                const votesStart =
                  position.start +
                  (request.state.courseForumConversationMessage.content
                    .slice(position.start)
                    .match(/^-\s+\[[\sx]+\]\s+/)?.[0]?.length ??
                    (() => {
                      throw new Error();
                    })());
                return { start: votesStart, end: votesStart };
              })();
        request.state.courseForumConversationMessage.content =
          request.state.courseForumConversationMessage.content.slice(
            0,
            position.start,
          ) +
          html`<votes>${JSON.stringify([...votes])}</votes>` +
          request.state.courseForumConversationMessage.content.slice(
            position.end,
          );
      }
      const contentTextContent =
        await application.partials.courseForumConversationMessageContentProcessor(
          {
            course: request.state.course,
            courseForumConversationMessageContent:
              request.state.courseForumConversationMessage.content,
            mode: "textContent",
          },
        );
      const contentSemanticSearch = await (
        await fetch("http://localhost:19000/vector-embedding", {
          method: "POST",
          headers: { "CSRF-Protection": "true" },
          body: new URLSearchParams({ text: contentTextContent }),
        })
      ).text();
      const contentSentimentAnalysis = (await (
        await fetch("http://localhost:19000/sentiment-analysis", {
          method: "POST",
          headers: { "CSRF-Protection": "true" },
          body: new URLSearchParams({ text: contentTextContent }),
        })
      ).json()) as {
        label: "positive" | "neutral" | "negative";
        score: number;
      };
      application.database.run(sql`
        update "courseForumConversationMessages"
        set
          "updatedAt" = ${Temporal.Now.instant().toString()},
          "content" = ${request.state.courseForumConversationMessage.content},
          "contentLexicalSearch" = ${utilities
            .tokenize(contentTextContent, {
              stopWords: application.applicationConfiguration.stopWords,
              stem: (token) => natural.PorterStemmer.stem(token),
            })
            .map((tokenWithPosition) => tokenWithPosition.token)
            .join(" ")},
          "contentSemanticSearch" = vec_f32 (${contentSemanticSearch}),
          "contentSentimentAnalysisType" = ${contentSentimentAnalysis.label},
          "contentSentimentAnalysisIntensity" = ${contentSentimentAnalysis.score}
        where
          "id" = ${request.state.courseForumConversationMessage.id};
      `);
      response.redirect!(
        `/courses/${request.state.course.publicId}/forum/${request.state.courseForumConversation.publicId}`,
      );
      for (const port of application.applicationConfiguration.ports)
        fetch(`http://localhost:${port}/__live-connections`, {
          method: "POST",
          headers: { "CSRF-Protection": "true" },
          body: new URLSearchParams({
            pathname: `^/courses/${request.state.course.publicId}/forum/${request.state.courseForumConversation.publicId}(?:$|/)`,
          }),
        });
    },
  });
};
