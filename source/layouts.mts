import * as serverTypes from "@radically-straightforward/server";
import sql from "@radically-straightforward/sqlite";
import html, { HTML } from "@radically-straightforward/html";
import css from "@radically-straightforward/css";
import javascript from "@radically-straightforward/javascript";
import * as caddy from "@radically-straightforward/caddy";
import { Application } from "./application.mjs";

export type ApplicationLayouts = {
  layouts: {
    base: ({
      request,
      response,
      head,
      headerBefore,
      headerAfter,
      body,
    }: {
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Course"]
      >;
      response: serverTypes.Response;
      head: HTML;
      headerBefore?: HTML;
      headerAfter?: HTML;
      body: HTML;
    }) => HTML;
    main: ({
      request,
      response,
      head,
      body,
    }: {
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Course"]
      >;
      response: serverTypes.Response;
      head: HTML;
      body: HTML;
    }) => HTML;
    twoColumns: ({
      request,
      response,
      head,
      sidebar,
      body,
    }: {
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Course"]
      >;
      response: serverTypes.Response;
      head: HTML;
      sidebar: HTML;
      body: HTML;
    }) => HTML;
  };
};

export default async (application: Application): Promise<void> => {
  css`
    @import "@radically-straightforward/javascript/static/index.css";
    @import "@fontsource-variable/roboto-flex/slnt.css";
    @import "@fontsource-variable/roboto-serif/wght.css";
    @import "@fontsource-variable/roboto-serif/wght-italic.css";
    @import "@fontsource-variable/roboto-mono/wght.css";
    @import "@fontsource-variable/roboto-mono/wght-italic.css";
    @import "bootstrap-icons/font/bootstrap-icons.css";

    .input--text {
      background-color: light-dark(
        var(--color--slate--10),
        var(--color--slate--0)
      );
      padding: var(--size--0-25rem) var(--size--0-5rem);
      border: var(--border-width--1px) solid
        light-dark(var(--color--slate--6), var(--color--slate--4));
      border-radius: var(--border-radius--0-25rem);
      transition-property: var(--transition-property--colors);
      transition-duration: var(--transition-duration--150ms);
      transition-timing-function: var(
        --transition-timing-function--ease-in-out
      );
      &:focus-within {
        border-color: light-dark(var(--color--blue--5), var(--color--blue--5));
      }
    }

    .input--checkbox,
    .input--radio {
      color: light-dark(var(--color--slate--10), var(--color--slate--0));
      background-color: light-dark(
        var(--color--slate--10),
        var(--color--slate--0)
      );
      width: var(--size--0-875rem);
      height: var(--size--0-875rem);
      border: var(--border-width--1px) solid
        light-dark(var(--color--slate--6), var(--color--slate--4));
      display: inline-flex;
      justify-content: center;
      align-items: center;
      transition-property: var(--transition-property--colors);
      transition-duration: var(--transition-duration--150ms);
      transition-timing-function: var(
        --transition-timing-function--ease-in-out
      );
      &:checked {
        background-color: light-dark(
          var(--color--blue--5),
          var(--color--blue--5)
        );
        border-color: light-dark(var(--color--blue--4), var(--color--blue--4));
      }
    }

    .input--checkbox {
      vertical-align: var(--size---0-125rem);
      border-radius: var(--border-radius--0-25rem);
      &::after {
        content: "\\f633";
        font-family: "bootstrap-icons";
      }
    }

    .input--radio {
      vertical-align: var(--size--1px);
      border-radius: var(--border-radius--circle);
      font-size: var(--size--0-375rem);
      &::after {
        content: "\\f287";
        font-family: "bootstrap-icons";
      }
    }

    .button {
      border-radius: var(--border-radius--0-25rem);
      cursor: pointer;
      user-select: none;
      transition-property: var(--transition-property--colors);
      transition-duration: var(--transition-duration--150ms);
      transition-timing-function: var(
        --transition-timing-function--ease-in-out
      );
      &.button--rectangle {
        padding: var(--size--0-25rem) var(--size--0-5rem);
      }
      &.button--square {
        aspect-ratio: var(--aspect-ratio--square);
        padding: var(--size--0-25rem);
      }
      &.button--icon .bi {
        display: flex;
      }
      &.button--transparent {
        &.button--rectangle {
          margin: var(--size---0-25rem) var(--size---0-5rem);
        }
        &.button--square {
          margin: var(--size---0-25rem);
        }
        &:hover,
        &:focus-within {
          background-color: light-dark(
            var(--color--slate--9),
            var(--color--slate--2)
          );
        }
        &:active {
          background-color: light-dark(
            var(--color--slate--8),
            var(--color--slate--1)
          );
        }
      }
      ${[
        "red",
        "orange",
        "amber",
        "yellow",
        "lime",
        "green",
        "emerald",
        "teal",
        "cyan",
        "sky",
        "blue",
        "indigo",
        "violet",
        "purple",
        "fuchsia",
        "pink",
        "rose",
      ].map(
        (color) => css`
          &.button--${color} {
            font-weight: var(--font-weight--600);
            color: light-dark(var(--color--white), var(--color--white));
            background-color: light-dark(
              var(--color--${color}--5),
              var(--color--${color}--5)
            );
            border: var(--border-width--1px) solid
              light-dark(var(--color--${color}--4), var(--color--${color}--4));
            &:hover,
            &:focus-within {
              background-color: light-dark(
                var(--color--${color}--6),
                var(--color--${color}--6)
              );
              border-color: light-dark(
                var(--color--${color}--5),
                var(--color--${color}--5)
              );
            }
            &:active {
              background-color: light-dark(
                var(--color--${color}--4),
                var(--color--${color}--4)
              );
              border-color: light-dark(
                var(--color--${color}--3),
                var(--color--${color}--3)
              );
            }
          }
        `,
      )}
      &.button--dropdown-menu {
        font-weight: var(--font-weight--400);
        width: calc(var(--size--0-5rem) + 100% + var(--size--0-5rem));
        border: none;
        border-radius: calc(
          var(--border-radius--0-25rem) - var(--border-width--1px)
        );
      }
    }

    .link {
      text-decoration: underline;
      color: light-dark(var(--color--blue--5), var(--color--blue--5));
      cursor: pointer;
      transition-property: var(--transition-property--colors);
      transition-duration: var(--transition-duration--150ms);
      transition-timing-function: var(
        --transition-timing-function--ease-in-out
      );
      &:hover,
      &:focus-within {
        color: light-dark(var(--color--blue--6), var(--color--blue--6));
      }
      &:active {
        color: light-dark(var(--color--blue--4), var(--color--blue--4));
      }
    }

    .highlight {
      background-color: light-dark(
        var(--color--yellow--8),
        var(--color--yellow--2)
      );
      padding: var(--size--0-125rem) var(--size--0-25rem);
      border-radius: var(--border-radius--0-25rem);
    }

    .separator {
      border-bottom: var(--border-width--1px) solid
        light-dark(var(--color--slate--8), var(--color--slate--2));
    }
  `;

  javascript`
    import * as javascript from "@radically-straightforward/javascript/static/index.mjs";
    import * as utilities from "@radically-straightforward/utilities";
    import html from "@radically-straightforward/html";
    import emailAddresses from "email-addresses";
    import { unified } from "unified";
    import rehypeParse from "rehype-parse";
    import rehypeRemark from "rehype-remark";
    import remarkGfm from "remark-gfm";
    import remarkMath from "remark-math";
    import remarkStringify from "remark-stringify";
  `;

  application.layouts.base = ({
    request,
    response,
    head,
    headerBefore = html``,
    headerAfter = html``,
    body,
  }) => html`
    <!doctype html>
    <html
      css="${
        request.state.user === undefined ||
        request.state.user.darkMode === "userDarkModeSystem"
          ? css`
              color-scheme: light dark;
            `
          : request.state.user.darkMode === "userDarkModeLight"
            ? css`
                color-scheme: light;
              `
            : request.state.user.darkMode === "userDarkModeDark"
              ? css`
                  color-scheme: dark;
                `
              : css``
      }"
      javascript="${javascript`
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (${request.state.userSession !== undefined} && ${request.state.userSession?.timeZone} !== timeZone) {
          await fetch("/settings/time-zone", {
            method: "PATCH",
            headers: { "CSRF-Protection": "true" },
            body: new URLSearchParams({ timeZone }),
          });
          window.location.reload();
          return;
        }
        if (${response.mayStartLiveConnection()})
          javascript.liveConnection(${request.id}, { reloadOnReconnect: ${application.userConfiguration.environment === "development"} });
      `}"
    >
      <head>
        <meta
          name="description"
          content="Communication platform for education"
        />
        <meta name="version" content="${application.version}" />
        <link rel="stylesheet" href="/${caddy.staticFiles["index.css"]}" />
        <script src="/${caddy.staticFiles["index.mjs"]}"></script>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, interactive-widget=resizes-content"
        />
        $${head}
      </head>
      <body
        css="${css`
          font-family: "Roboto Flex Variable", var(--font-family--sans-serif);
          font-size: var(--font-size--0-875rem);
          line-height: var(--font-size--0-875rem--line-height);
          color: light-dark(var(--color--black), var(--color--white));
          background-color: light-dark(
            var(--color--white),
            var(--color--black)
          );
          position: fixed;
          inset: var(--size--0rem);
          overflow: hidden;
          display: flex;
          flex-direction: column;
        `}"
      >
        $${(() => {
          const flash = request.getFlash?.();
          return typeof flash === "string"
            ? html`
                <div
                  key="flash"
                  css="${css`
                    & > * {
                      width: max-content;
                      max-width: min(
                        calc(100% - var(--size--2rem)),
                        var(--size--24rem)
                      );
                      padding: var(--size--0-25rem) var(--size--0-5rem);
                      border: var(--border-width--1px) solid;
                      border-radius: var(--border-radius--0-25rem);
                      margin: var(--size--0rem) auto;
                      box-shadow: var(--box-shadow--3);
                      position: fixed;
                      top: var(--size--2rem);
                      left: var(--size--0-5rem);
                      right: var(--size--0-5rem);
                      z-index: var(--z-index--flash);

                      ${[
                        "red",
                        "orange",
                        "amber",
                        "yellow",
                        "lime",
                        "green",
                        "emerald",
                        "teal",
                        "cyan",
                        "sky",
                        "blue",
                        "indigo",
                        "violet",
                        "purple",
                        "fuchsia",
                        "pink",
                        "rose",
                      ].map(
                        (color) => css`
                          &.flash--${color} {
                            color: light-dark(
                              var(--color--${color}--2),
                              var(--color--${color}--8)
                            );
                            background-color: light-dark(
                              var(--color--${color}--10),
                              var(--color--${color}--0)
                            );
                            border-color: light-dark(
                              var(--color--${color}--6),
                              var(--color--${color}--4)
                            );
                          }
                        `,
                      )}
                    }
                  `}"
                  javascript="${javascript`
                    this.morph = false;
                    await utilities.sleep(5 * 1000);
                    this.remove();
                  `}"
                >
                  $${flash}
                </div>
              `
            : html``;
        })()}
        $${
          request.state.courseParticipation !== undefined
            ? html`
                <div
                  key="courseParticipation--decoration ${
                    request.state.courseParticipation.decorationColor
                  }"
                  style="
                  --background-color--light: var(--color--${
                    request.state.courseParticipation.decorationColor
                  }--500);
                  --background-color--dark: var(--color--${
                    request.state.courseParticipation.decorationColor
                  }--500);
                  --border-color--light: var(--color--${
                    request.state.courseParticipation.decorationColor
                  }--600);
                  --border-color--dark: var(--color--${
                    request.state.courseParticipation.decorationColor
                  }--600);
                "
                  css="${css`
                    background-color: light-dark(
                      var(--background-color--light),
                      var(--background-color--dark)
                    );
                    height: var(--size--0-25rem);
                    border-bottom: var(--border-width--1px) solid
                      light-dark(
                        var(--border-color--light),
                        var(--border-color--dark)
                      );
                  `}"
                ></div>
              `
            : html``
        }
        $${(() => {
          const headerCourseNavigation =
            request.state.user !== undefined &&
            request.state.course !== undefined &&
            request.state.courseParticipation !== undefined
              ? html`
                  <a
                    href="/courses/${request.state.course.publicId}/forum"
                    class="button button--rectangle button--transparent"
                    css="${css`
                      display: flex;
                      gap: var(--size--0-125rem);
                    `} ${
                      request.URL.pathname.startsWith(
                        `/courses/${request.state.course.publicId}/forum/`,
                      )
                        ? css`
                            font-weight: var(--font-weight--800);
                          `
                        : css``
                    }"
                  >
                    Forum
                    $${
                      application.database.get(
                        sql`
                          select true
                          from "courseForumConversationMessages"
                          join "courseForumConversations" on
                            "courseForumConversationMessages"."courseForumConversation" = "courseForumConversations"."id" and
                            "courseForumConversations"."course" = ${request.state.course.id}
                            and (
                              "courseForumConversations"."courseForumConversationVisibility" = 'courseForumConversationVisibilityEveryone'
                              ${
                                request.state.courseParticipation
                                  .courseParticipationRole ===
                                "courseParticipationRoleInstructor"
                                  ? sql`
                                      or
                                      "courseForumConversations"."courseForumConversationVisibility" = 'courseForumConversationVisibilityCourseParticipationRoleInstructorsAndCourseForumConversationParticipations'
                                    `
                                  : sql``
                              }
                              or (
                                select true
                                from "courseForumConversationParticipations"
                                where
                                  "courseForumConversations"."id" = "courseForumConversationParticipations"."courseForumConversation" and
                                  "courseForumConversationParticipations"."courseParticipation" = ${request.state.courseParticipation.id}
                              )
                            )
                          left join "courseForumConversationMessageViews" on
                            "courseForumConversationMessages"."id" = "courseForumConversationMessageViews"."courseForumConversationMessage" and
                            "courseForumConversationMessageViews"."courseParticipation" = ${request.state.courseParticipation.id}
                          where
                            ${
                              request.state.courseParticipation
                                .courseParticipationRole !==
                              "courseParticipationRoleInstructor"
                                ? sql`
                                    "courseForumConversationMessages"."courseForumConversationMessageVisibility" != 'courseForumConversationMessageVisibilityCourseParticipationRoleInstructors' and
                                  `
                                : sql``
                            }
                            "courseForumConversationMessageViews"."id" is null
                          limit 1;
                        `,
                      ) !== undefined
                        ? html`
                            <span
                              css="${css`
                                font-size: var(--size--0-375rem);
                                line-height: var(
                                  --font-size--0-875rem--line-height
                                );
                                color: light-dark(
                                  var(--color--blue--5),
                                  var(--color--blue--5)
                                );
                              `}"
                            >
                              <i class="bi bi-circle-fill"></i>
                            </span>
                          `
                        : html``
                    }
                  </a>
                  $${
                    Boolean(request.state.course.courseAIEnabled)
                      ? html`
                          <a
                            href="/courses/${request.state.course.publicId}/ai"
                            class="button button--rectangle button--transparent"
                            css="${
                              request.URL.pathname.match(
                                new RegExp(
                                  `^/courses/${request.state.course.publicId}/ai(?:$|/)`,
                                ),
                              )
                                ? css`
                                    font-weight: var(--font-weight--800);
                                  `
                                : css``
                            }"
                          >
                            Course AI
                          </a>
                        `
                      : html``
                  }
                  <a
                    href="/courses/${request.state.course.publicId}/settings"
                    class="button button--rectangle button--transparent"
                    css="${
                      request.URL.pathname ===
                      `/courses/${request.state.course.publicId}/settings`
                        ? css`
                            font-weight: var(--font-weight--800);
                          `
                        : css``
                    }"
                  >
                    Course settings
                  </a>
                `
              : html``;
          return html`
            <div
              key="header"
              css="${css`
                padding: var(--size--0-5rem) var(--size--1rem);
                border-bottom: var(--border-width--1px) solid
                  light-dark(var(--color--slate--8), var(--color--slate--2));
                display: flex;
                align-items: center;
                gap: var(--size--1rem);
              `}"
            >
              $${headerBefore}
              <a
                key="header--logo"
                href="/"
                class="button button--rectangle button--transparent"
                css="${css`
                  font-family:
                    "Roboto Serif Variable", var(--font-family--serif);
                  font-weight: var(--font-weight--900);
                  font-size: var(--font-size--1rem);
                  line-height: var(--font-size--1rem--line-height);
                  display: flex;
                  gap: var(--size--0-25rem);
                  align-items: center;
                `}"
              >
                <svg width="24" height="24" viewBox="0 0 24 24">
                  <path
                    d="M 3 3 L 9 9 L 3 9 L 9 3 L 3 15 L 9 21 L 9 15 L 3 21 L 15 15 L 21 21 L 21 15 L 15 21 L 21 9 L 15 3 L 21 3 L 15 9 Z"
                    fill="none"
                    stroke="currentColor"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                <div>Courselore</div>
              </a>
              <div
                key="header--course"
                css="${css`
                  flex: 1;
                  min-width: var(--size--0rem);
                  display: flex;
                  gap: var(--size--1rem);
                `}"
              >
                $${
                  request.state.user !== undefined &&
                  request.state.course !== undefined &&
                  request.state.courseParticipation !== undefined
                    ? html`
                        <button
                          type="button"
                          class="button button--rectangle button--transparent"
                          css="${css`
                            max-width: 100%;
                            display: flex;
                            gap: var(--size--0-25rem);
                            align-items: center;
                          `}"
                          javascript="${javascript`
                          javascript.popover({ element: this, trigger: "click", remainOpenWhileFocused: true });
                        `}"
                        >
                          <div
                            css="${css`
                              white-space: nowrap;
                              overflow: hidden;
                              text-overflow: ellipsis;
                            `}"
                          >
                            ${request.state.course.name}
                          </div>
                          <i class="bi bi-chevron-down"></i>
                        </button>
                        <div
                          type="popover"
                          css="${css`
                            display: flex;
                            flex-direction: column;
                            gap: var(--size--0-5rem);
                          `}"
                        >
                          $${application.database
                            .all<{
                              id: number;
                              course: number;
                              courseParticipationRole:
                                | "courseParticipationRoleInstructor"
                                | "courseParticipationRoleStudent";
                            }>(
                              sql`
                              select
                                "courseParticipations"."id" as "id",
                                "courseParticipations"."course" as "course",
                                "courseParticipations"."courseParticipationRole" as "courseParticipationRole"
                              from "courseParticipations"
                              join "courses" on
                                "courseParticipations"."course" = "courses"."id" and
                                "courseParticipations"."user" = ${request.state.user.id}
                              order by
                                "courses"."courseState" = 'courseStateActive' desc,
                                "courseParticipations"."id" desc;
                            `,
                            )
                            .map((courseParticipation) => {
                              const course = application.database.get<{
                                id: number;
                                publicId: string;
                                name: string;
                                information: string | null;
                                courseState:
                                  "courseStateActive" | "courseStateArchived";
                              }>(
                                sql`
                                select
                                  "id",
                                  "publicId",
                                  "name",
                                  "information",
                                  "courseState"
                                from "courses"
                                where "id" = ${courseParticipation.course};
                              `,
                              );
                              if (course === undefined) throw new Error();
                              return html`
                                <a
                                  key="course-selector ${course.publicId}"
                                  href="/courses/${course.publicId}"
                                  class="button button--rectangle button--transparent ${
                                    request.URL.pathname.match(
                                      new RegExp(
                                        `^/courses/${course.publicId}(?:$|/)`,
                                      ),
                                    )
                                      ? "button--blue"
                                      : ""
                                  } button--dropdown-menu"
                                  css="${css`
                                    display: flex;
                                    gap: var(--size--0-5rem);
                                  `}"
                                  javascript="${javascript`
                                  this.onclick = () => {
                                    document.querySelector("body").click();
                                  };
                                `}"
                                >
                                  <div
                                    css="${css`
                                      flex: 1;
                                    `}"
                                  >
                                    <div
                                      css="${css`
                                        font-weight: var(--font-weight--500);
                                      `}"
                                    >
                                      ${course.name}
                                    </div>
                                    $${(() => {
                                      const courseInformationHTML = [
                                        course.courseState ===
                                        "courseStateArchived"
                                          ? html`<span
                                              css="${css`
                                                font-weight: var(
                                                  --font-weight--700
                                                );
                                                [key~="course-selector"]:not(
                                                    .button--blue
                                                  )
                                                  & {
                                                  color: light-dark(
                                                    var(--color--red--5),
                                                    var(--color--red--5)
                                                  );
                                                }
                                              `}"
                                              >Archived</span
                                            >`
                                          : html``,
                                        html`${course.information ?? ""}`,
                                      ]
                                        .filter(
                                          (courseInformationPart) =>
                                            courseInformationPart !== "",
                                        )
                                        .join(" · ");
                                      return courseInformationHTML !== html``
                                        ? html`
                                            <div
                                              css="${css`
                                                font-size: var(
                                                  --font-size--0-75rem
                                                );
                                                line-height: var(
                                                  --font-size--0-75rem--line-height
                                                );
                                                [key~="course-selector"]:not(
                                                    .button--blue
                                                  )
                                                  & {
                                                  color: light-dark(
                                                    var(--color--slate--4),
                                                    var(--color--slate--6)
                                                  );
                                                }
                                                [key~="course-selector"].button--blue
                                                  & {
                                                  color: light-dark(
                                                    var(--color--blue--8),
                                                    var(--color--blue--8)
                                                  );
                                                }
                                              `}"
                                            >
                                              $${courseInformationHTML}
                                            </div>
                                          `
                                        : html``;
                                    })()}
                                  </div>
                                  <div
                                    css="${css`
                                      font-size: var(--size--0-375rem);
                                      line-height: var(
                                        --font-size--0-875rem--line-height
                                      );
                                      color: light-dark(
                                        var(--color--blue--5),
                                        var(--color--blue--5)
                                      );
                                    `} ${
                                      request.state.course!.id === course.id ||
                                      application.database.get(
                                        sql`
                                      select true
                                      from "courseForumConversationMessages"
                                      join "courseForumConversations" on
                                        "courseForumConversationMessages"."courseForumConversation" = "courseForumConversations"."id" and
                                        "courseForumConversations"."course" = ${course.id}
                                        and (
                                          "courseForumConversations"."courseForumConversationVisibility" = 'courseForumConversationVisibilityEveryone'
                                          ${
                                            courseParticipation.courseParticipationRole ===
                                            "courseParticipationRoleInstructor"
                                              ? sql`
                                                  or
                                                  "courseForumConversations"."courseForumConversationVisibility" = 'courseForumConversationVisibilityCourseParticipationRoleInstructorsAndCourseForumConversationParticipations'
                                                `
                                              : sql``
                                          }
                                          or (
                                            select true
                                            from "courseForumConversationParticipations"
                                            where
                                              "courseForumConversations"."id" = "courseForumConversationParticipations"."courseForumConversation" and
                                              "courseForumConversationParticipations"."courseParticipation" = ${courseParticipation.id}
                                          )
                                        )
                                      left join "courseForumConversationMessageViews" on
                                        "courseForumConversationMessages"."id" = "courseForumConversationMessageViews"."courseForumConversationMessage" and
                                        "courseForumConversationMessageViews"."courseParticipation" = ${courseParticipation.id}
                                      where
                                        ${
                                          courseParticipation.courseParticipationRole !==
                                          "courseParticipationRoleInstructor"
                                            ? sql`
                                                "courseForumConversationMessages"."courseForumConversationMessageVisibility" != 'courseForumConversationMessageVisibilityCourseParticipationRoleInstructors' and
                                              `
                                            : sql``
                                        }
                                        "courseForumConversationMessageViews"."id" is null
                                      limit 1;
                                    `,
                                      ) === undefined
                                        ? css`
                                            visibility: hidden;
                                          `
                                        : css``
                                    }"
                                  >
                                    <i class="bi bi-circle-fill"></i>
                                  </div>
                                </a>
                              `;
                            })}
                          <hr class="separator" />
                          $${
                            request.state.systemSettings !== undefined &&
                            ((request.state.systemSettings
                              .userRolesWhoMayCreateCourses ===
                              "userRoleUser" &&
                              (request.state.user.userRole === "userRoleUser" ||
                                request.state.user.userRole ===
                                  "userRoleStaff" ||
                                request.state.user.userRole ===
                                  "userRoleSystemAdministrator")) ||
                              (request.state.systemSettings
                                .userRolesWhoMayCreateCourses ===
                                "userRoleStaff" &&
                                (request.state.user.userRole ===
                                  "userRoleStaff" ||
                                  request.state.user.userRole ===
                                    "userRoleSystemAdministrator")) ||
                              (request.state.systemSettings
                                .userRolesWhoMayCreateCourses ===
                                "userRoleSystemAdministrator" &&
                                request.state.user.userRole ===
                                  "userRoleSystemAdministrator"))
                              ? html`
                                  <a
                                    href="/courses/new"
                                    class="button button--rectangle button--transparent button--dropdown-menu"
                                    javascript="${javascript`
                                  this.onclick = () => {
                                    document.querySelector("body").click();
                                  };
                                `}"
                                    >Create a new course</a
                                  >
                                `
                              : html``
                          }
                          <div>
                            <button
                              type="button"
                              class="button button--rectangle button--transparent button--dropdown-menu"
                              javascript="${javascript`
                              javascript.popover({ element: this, trigger: "click" });
                            `}"
                            >
                              Join an existing course
                            </button>
                            <div type="popover">
                              To join an existing course you must receive an
                              invitation from the instructors, either via an
                              invitation link or via email.
                            </div>
                          </div>
                        </div>
                        <div
                          key="header--course--navigation"
                          css="${css`
                            display: flex;
                            gap: var(--size--1rem);
                            @media (max-width: 899px) {
                              display: none;
                            }
                          `}"
                        >
                          $${headerCourseNavigation}
                        </div>
                      `
                    : request.state.user !== undefined &&
                        application.database.get(
                          sql`
                          select true
                          from "courseParticipations"
                          where "user" = ${request.state.user.id}
                          limit 1;
                        `,
                        )
                      ? html`
                          <a
                            href="/"
                            class="button button--rectangle button--transparent"
                          >
                            <i class="bi bi-arrow-left"></i> Return to courses
                          </a>
                        `
                      : html``
                }
              </div>
              $${
                request.state.user !== undefined
                  ? html`
                      <button
                        key="header--user"
                        type="button"
                        class="button button--square button--transparent"
                        javascript="${javascript`
                        javascript.popover({ element: this, trigger: "click", placement: "bottom-end" });
                      `}"
                      >
                        $${application.partials.userAvatar({
                          user: request.state.user,
                          onlineIndicator: false,
                        })}
                      </button>
                      <div
                        type="popover"
                        css="${css`
                          display: flex;
                          flex-direction: column;
                          gap: var(--size--0-5rem);
                        `}"
                      >
                        <div
                          css="${css`
                            display: flex;
                            gap: var(--size--0-5rem);
                          `}"
                        >
                          <div>
                            $${application.partials.userAvatar({
                              user: request.state.user,
                              onlineIndicator: false,
                              size: 9,
                            })}
                          </div>
                          <div>
                            <div
                              css="${css`
                                font-weight: var(--font-weight--700);
                              `}"
                            >
                              ${request.state.user.name}
                            </div>
                            <div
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
                              ${request.state.user.email}
                            </div>
                          </div>
                        </div>
                        <hr class="separator" />
                        $${
                          request.state.user.userRole ===
                          "userRoleSystemAdministrator"
                            ? html`
                                <a
                                  href="/system-settings"
                                  class="button button--rectangle button--transparent button--dropdown-menu"
                                >
                                  System settings
                                </a>
                              `
                            : html``
                        }
                        <a
                          href="/settings"
                          class="button button--rectangle button--transparent button--dropdown-menu"
                        >
                          User settings
                        </a>
                        <div
                          type="form"
                          method="POST"
                          action="/authentication/sign-out"
                        >
                          <button
                            type="submit"
                            class="button button--rectangle button--transparent button--dropdown-menu"
                          >
                            Sign out
                          </button>
                        </div>
                      </div>
                    `
                  : html``
              }
              $${headerAfter}
            </div>
            $${
              request.state.user !== undefined &&
              request.state.course !== undefined &&
              request.state.courseParticipation !== undefined
                ? html`
                    <div
                      key="header--course--navigation"
                      css="${css`
                        padding: var(--size--0-5rem) var(--size--1rem);
                        border-bottom: var(--border-width--1px) solid
                          light-dark(
                            var(--color--slate--8),
                            var(--color--slate--2)
                          );
                        display: flex;
                        align-items: center;
                        flex-wrap: wrap;
                        column-gap: var(--size--1rem);
                        row-gap: var(--size--0-5rem);
                        @media (min-width: 900px) {
                          display: none;
                        }
                      `}"
                    >
                      $${headerCourseNavigation}
                    </div>
                  `
                : html``
            }
          `;
        })()}
        <div
          key="main"
          css="${css`
            flex: 1;
            min-height: var(--size--0rem);
          `}"
        >
          $${body}
        </div>
      </body>
    </html>
  `;

  application.layouts.main = ({ request, response, head, body }) =>
    application.layouts.base({
      request,
      response,
      head,
      body: html`
        <div
          key="main--main ${request.URL.pathname}${request.URL.search}"
          class="scroll"
          css="${css`
            width: 100%;
            height: 100%;
          `}"
        >
          <div
            css="${css`
              max-width: var(--size--42rem);
              padding: var(--size--0-5rem) var(--size--1rem);
              margin: var(--size--0rem) auto;
            `}"
          >
            $${body}
          </div>
        </div>
      `,
    });

  application.layouts.twoColumns = ({
    request,
    response,
    head,
    sidebar,
    body,
  }) => {
    if (request.state.user === undefined) throw new Error();
    return application.layouts.base({
      request,
      response,
      head,
      headerBefore: html`
        <button
          key="header--hamburger"
          type="button"
          class="button button--square button--icon button--transparent"
          css="${css`
            font-size: var(--font-size--1-25rem);
            line-height: var(--size--0rem);
            @media (min-width: 900px) {
              display: none;
            }
          `}"
          javascript="${javascript`
            this.onclick = () => {
              javascript.stateAdd(document.querySelector('[key~="main--two-column-layout"]'), "sidebar--open");
            };
          `}"
        >
          <i class="bi bi-list"></i>
        </button>
      `,
      body: html`
        <div
          key="main--two-column-layout"
          css="${css`
            width: 100%;
            height: 100%;
            display: flex;
          `}"
          javascript="${javascript`
            if (${!request.liveConnection}) this.removeAttribute("state");
          `}"
        >
          <div
            key="sidebar"
            style="--width: ${String(request.state.user.sidebarWidth)}px;"
            css="${css`
              border-right: var(--border-width--1px) solid
                light-dark(var(--color--slate--8), var(--color--slate--2));
              display: flex;
              flex-direction: column;
              @media (max-width: 899px) {
                background-color: light-dark(
                  var(--color--white),
                  var(--color--black)
                );
                max-width: var(--size--28rem);
                position: fixed;
                inset: var(--size--0rem) var(--size--3-5rem) var(--size--0rem)
                  var(--size--0rem);
                z-index: var(--z-index--overlay);
                transition-property: var(--transition-property--transform);
                transition-duration: var(--transition-duration--200ms);
                transition-timing-function: var(
                  --transition-timing-function--ease-in-out
                );
                [key~="main--two-column-layout"]:not([state~="sidebar--open"])
                  & {
                  translate: -101%;
                }
                [key~="main--two-column-layout"][state~="sidebar--open"] & {
                  box-shadow: var(--box-shadow--6);
                }
              }
              @media (min-width: 900px) {
                width: var(--width);
              }
            `}"
          >
            <div
              key="sidebar--close"
              css="${css`
                border-bottom: var(--border-width--1px) solid
                  light-dark(var(--color--slate--8), var(--color--slate--2));
                padding: var(--size--0-5rem) var(--size--1rem);
                display: flex;
                @media (min-width: 900px) {
                  display: none;
                }
              `}"
            >
              <button
                type="button"
                class="button button--square button--icon button--transparent"
                css="${css`
                  font-size: var(--font-size--1rem);
                  line-height: var(--size--0rem);
                `}"
                javascript="${javascript`
                  this.onclick = () => {
                    javascript.stateRemove(document.querySelector('[key~="main--two-column-layout"]'), "sidebar--open");
                  };
                `}"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
            $${sidebar}
          </div>
          <div
            key="sidebar--backdrop"
            css="${css`
              background-color: light-dark(
                var(--color--black),
                var(--color--white)
              );
              position: fixed;
              inset: var(--size--0rem);
              z-index: var(--z-index--overlay--backdrop);
              visibility: hidden;
              opacity: var(--opacity--0);
              cursor: pointer;
              transition-property: var(--transition-property--opacity);
              transition-duration: var(--transition-duration--200ms);
              transition-timing-function: var(
                --transition-timing-function--ease-in-out
              );
              @media (max-width: 899px) {
                [key~="main--two-column-layout"][state~="sidebar--open"] & {
                  visibility: visible;
                  opacity: var(--opacity--30);
                }
              }
            `}"
            javascript="${javascript`
              this.onclick = () => {
                javascript.stateRemove(document.querySelector('[key~="main--two-column-layout"]'), "sidebar--open");
              };
            `}"
          ></div>
          <div
            key="sidebar--resize-handle"
            css="${css`
              position: relative;
              @media (max-width: 899px) {
                display: none;
              }
            `}"
          >
            <div
              css="${css`
                width: var(--border-width--4px);
                height: 100%;
                position: absolute;
                translate: -50%;
                z-index: var(--z-index--overlay);
                cursor: col-resize;
                pointer-events: auto;
                transition-property: var(--transition-property--colors);
                transition-delay: var(--transition-duration--150ms);
                transition-duration: var(--transition-duration--150ms);
                transition-timing-function: var(
                  --transition-timing-function--ease-in-out
                );
                &:hover,
                &[state~="active"] {
                  background-color: light-dark(
                    var(--color--blue--5),
                    var(--color--blue--5)
                  );
                }
              `}"
              javascript="${javascript`
                this.onpointerdown = (event) => {
                  if (event.button !== 0) return;
                  javascript.stateAdd(this, "active");
                  javascript.stateAdd(document.querySelector("body"), "noninteractive");
                  document.querySelector("body").style.cursor = "col-resize";
                  document.onpointermove = (event) => {
                    this.closest('[key~="main--two-column-layout"]').querySelector('[key~="sidebar"]').style.setProperty("--width", String(Math.min(Math.max(Math.floor(event.clientX), 60 * 4), 112 * 4)) + "px");
                  };
                  document.onpointerup = () => {
                    javascript.stateRemove(this, "active");
                    javascript.stateRemove(document.querySelector("body"), "noninteractive");
                    document.querySelector("body").style.cursor = "";
                    document.onpointermove = undefined;
                    document.onpointerup = undefined;
                    updateSidebarWidth();
                  };
                };
                this.ondblclick = () => {
                  this.closest('[key~="main--two-column-layout"]').querySelector('[key~="sidebar"]').style.setProperty("--width", String(80 * 4) +"px");
                  updateSidebarWidth();
                };
                const updateSidebarWidth = utilities.throttle(async () => {
                  await fetch("/settings/sidebar-width", {
                    method: "PATCH",
                    headers: { "CSRF-Protection": "true" },
                    body: new URLSearchParams({ sidebarWidth: this.closest('[key~="main--two-column-layout"]').querySelector('[key~="sidebar"]').style.getPropertyValue("--width").slice(0, -"px".length) }),
                  });
                });
              `}"
            ></div>
          </div>
          <div
            key="main--main ${request.URL.pathname}${request.URL.search}"
            css="${css`
              flex: 1;
            `}"
          >
            $${body}
          </div>
        </div>
      `,
    });
  };
};
