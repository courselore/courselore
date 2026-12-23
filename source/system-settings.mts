import * as serverTypes from "radically-straightforward/server";
import * as utilities from "radically-straightforward/utilities";
import sql from "radically-straightforward/sqlite";
import html from "radically-straightforward/html";
import css from "radically-straightforward/css";
import javascript from "radically-straightforward/javascript";
import { Application } from "./application.mjs";

export default async (application: Application): Promise<void> => {
  application.webServer?.push({
    method: "GET",
    pathname: "/system-settings",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        request.state.systemSettings === undefined ||
        request.state.user === undefined ||
        request.state.user.userRole !== "userRoleSystemAdministrator"
      )
        return;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>System settings · Courselore</title>`,
          body: html`
            <div
              css="${css`
                display: flex;
                flex-direction: column;
                gap: var(--size--0-5rem);
              `}"
            >
              <div
                css="${css`
                  font-size: var(--font-size--1rem);
                  line-height: var(--font-size--1rem--line-height);
                  font-weight: var(--font-weight--800);
                `}"
              >
                System settings
              </div>
              <details>
                <summary
                  class="button button--rectangle button--transparent"
                  css="${css` font-weight: var(--font-weight--500); `}"
                >
                  <span
                    css="${css`
                      display: inline-block;
                      transition-property: var(
                        --transition-property--transform
                      );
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
                  General settings
                </summary>
                <div
                  type="form"
                  method="PATCH"
                  action="/system-settings/general-settings"
                  css="${css`
                    padding: var(--size--0-5rem) var(--size--0rem);
                    border-bottom: var(--border-width--1px) solid
                      light-dark(var(--color--slate--8), var(--color--slate--2));
                    display: flex;
                    flex-direction: column;
                    gap: var(--size--1rem);
                  `}"
                >
                  <div
                    css="${css`
                      display: flex;
                      flex-direction: column;
                      gap: var(--size--0-25rem);
                    `}"
                  >
                    <div
                      css="${css`
                        font-size: var(--font-size--0-75rem);
                        line-height: var(--font-size--0-75rem--line-height);
                        font-weight: var(--font-weight--600);
                        color: light-dark(
                          var(--color--slate--5),
                          var(--color--slate--5)
                        );
                      `}"
                    >
                      User roles who may create courses
                    </div>
                    <form
                      css="${css`
                        display: flex;
                        flex-direction: column;
                        gap: var(--size--0-5rem);
                      `}"
                    >
                      <label
                        class="button button--rectangle button--transparent"
                      >
                        <input
                          type="radio"
                          name="userRolesWhoMayCreateCourses"
                          value="userRoleUser"
                          $${request.state.systemSettings
                            .userRolesWhoMayCreateCourses === "userRoleUser"
                            ? html`checked`
                            : html``}
                          class="input--radio"
                        />  User
                      </label>
                      <label
                        class="button button--rectangle button--transparent"
                      >
                        <input
                          type="radio"
                          name="userRolesWhoMayCreateCourses"
                          value="userRoleStaff"
                          $${request.state.systemSettings
                            .userRolesWhoMayCreateCourses === "userRoleStaff"
                            ? html`checked`
                            : html``}
                          class="input--radio"
                        />  Staff
                      </label>
                      <label
                        class="button button--rectangle button--transparent"
                      >
                        <input
                          type="radio"
                          name="userRolesWhoMayCreateCourses"
                          value="userRoleSystemAdministrator"
                          $${request.state.systemSettings
                            .userRolesWhoMayCreateCourses ===
                          "userRoleSystemAdministrator"
                            ? html`checked`
                            : html``}
                          class="input--radio"
                        />  System administrator
                      </label>
                    </form>
                  </div>
                  <div
                    css="${css`
                      font-size: var(--font-size--0-75rem);
                      line-height: var(--font-size--0-75rem--line-height);
                    `}"
                  >
                    <button
                      type="submit"
                      class="button button--rectangle button--blue"
                    >
                      Update general settings
                    </button>
                  </div>
                </div>
              </details>
              <details>
                <summary
                  class="button button--rectangle button--transparent"
                  css="${css` font-weight: var(--font-weight--500); `}"
                >
                  <span
                    css="${css`
                      display: inline-block;
                      transition-property: var(
                        --transition-property--transform
                      );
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
                  Users
                </summary>
                <div
                  type="form"
                  method="PATCH"
                  action="/system-settings/users"
                  css="${css`
                    padding: var(--size--0-5rem) var(--size--0rem);
                    border-bottom: var(--border-width--1px) solid
                      light-dark(var(--color--slate--8), var(--color--slate--2));
                    display: flex;
                    flex-direction: column;
                    gap: var(--size--1rem);
                  `}"
                  javascript="${javascript`
                    this.morph = false;
                    this.onsubmit = () => {
                      delete this.morph;
                    };
                  `}"
                >
                  $${(() => {
                    const users = application.database.all<{
                      id: number;
                      publicId: string;
                      name: string;
                      email: string;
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
                      userRole:
                        | "userRoleSystemAdministrator"
                        | "userRoleStaff"
                        | "userRoleUser";
                    }>(sql`
                      select
                        "id",
                        "publicId",
                        "name",
                        "email",
                        "avatarColor",
                        "avatarImage",
                        "userRole"
                      from
                        "users"
                      order by
                        "userRole" = 'userRoleSystemAdministrator' desc,
                        "userRole" = 'userRoleStaff' desc,
                        "name" asc;
                    `);
                    return html`
                      <div
                        css="${css`
                          font-size: var(--font-size--0-75rem);
                          line-height: var(--font-size--0-75rem--line-height);
                          color: light-dark(
                            var(--color--slate--4),
                            var(--color--slate--6)
                          );
                        `}"
                      >
                        ${String(users.length)}
                        user${users.length === 1 ? "" : "s"} /
                        ${String(
                          users.filter(
                            (user) =>
                              user.userRole === "userRoleSystemAdministrator",
                          ).length,
                        )}
                        role system administrator ·
                        ${String(
                          users.filter(
                            (user) => user.userRole === "userRoleStaff",
                          ).length,
                        )}
                        role staff ·
                        ${String(
                          users.filter(
                            (user) => user.userRole === "userRoleUser",
                          ).length,
                        )}
                        role user /
                        ${String(
                          users.filter(
                            (user) =>
                              application.database.get(sql`
                                select
                                  true
                                from
                                  "userSessions"
                                where
                                  "user" = ${user.id}
                                  and
                                  ${Temporal.Now.instant()
                                    .subtract({ minutes: 6 })
                                    .toString()} < "lastUsedAt";
                              `) !== undefined,
                          ).length,
                        )}
                        online
                      </div>
                      $${users.map(
                        (user) => html`
                          <div
                            key="user ${user.publicId}"
                            css="${css`
                              display: flex;
                              align-items: center;
                              gap: var(--size--0-75rem);
                            `}"
                          >
                            <input
                              type="hidden"
                              name="usersPublicIds[]"
                              value="${user.publicId}"
                            />
                            <div>
                              $${application.partials.userAvatar({
                                user,
                                size: 9,
                              })}
                            </div>
                            <div
                              css="${css`
                                display: flex;
                                flex-direction: column;
                                gap: var(--size--0-25rem);
                              `}"
                            >
                              <div>
                                <span
                                  css="${css`
                                    font-weight: var(--font-weight--500);
                                  `}"
                                  >${user.name}</span
                                >  <span
                                  css="${css`
                                    font-family:
                                      "Roboto Mono Variable",
                                      var(--font-family--monospace);
                                    font-size: var(--font-size--0-75rem);
                                    line-height: var(
                                      --font-size--0-75rem--line-height
                                    );
                                    color: light-dark(
                                      var(--color--slate--4),
                                      var(--color--slate--6)
                                    );
                                  `}"
                                  >${`<${user.email}>`}</span
                                >
                              </div>
                              <div
                                css="${css`
                                  font-size: var(--font-size--0-75rem);
                                  line-height: var(
                                    --font-size--0-75rem--line-height
                                  );
                                  font-weight: var(--font-weight--600);
                                  color: light-dark(
                                    var(--color--slate--4),
                                    var(--color--slate--6)
                                  );
                                  display: flex;
                                  align-items: baseline;
                                  flex-wrap: wrap;
                                  column-gap: var(--size--1rem);
                                  row-gap: var(--size--0-5rem);
                                `}"
                              >
                                <button
                                  type="button"
                                  class="button button--rectangle button--transparent"
                                  javascript="${javascript`
                                    radicallyStraightforward.popover({
                                      element: this,
                                      trigger: "click",
                                    });
                                  `}"
                                >
                                  <form>
                                    <span
                                      css="${css`
                                        color: light-dark(
                                          var(--color--slate--5),
                                          var(--color--slate--5)
                                        );
                                      `}"
                                      >Role:</span
                                    >  <input
                                      type="radio"
                                      name="users[${user.publicId}].userRole"
                                      value="userRoleSystemAdministrator"
                                      required
                                      $${user.userRole ===
                                      "userRoleSystemAdministrator"
                                        ? html`checked`
                                        : html``}
                                      hidden
                                    /><span
                                      css="${css`
                                        :not(:checked) + & {
                                          display: none;
                                        }
                                      `}"
                                      >System administrator</span
                                    ><input
                                      type="radio"
                                      name="users[${user.publicId}].userRole"
                                      value="userRoleStaff"
                                      required
                                      $${user.userRole === "userRoleStaff"
                                        ? html`checked`
                                        : html``}
                                      hidden
                                    /><span
                                      css="${css`
                                        :not(:checked) + & {
                                          display: none;
                                        }
                                      `}"
                                      >Staff</span
                                    ><input
                                      type="radio"
                                      name="users[${user.publicId}].userRole"
                                      value="userRoleUser"
                                      required
                                      $${user.userRole === "userRoleUser"
                                        ? html`checked`
                                        : html``}
                                      hidden
                                    /><span
                                      css="${css`
                                        :not(:checked) + & {
                                          display: none;
                                        }
                                      `}"
                                      >User</span
                                    > <i class="bi bi-chevron-down"></i>
                                  </form>
                                </button>
                                <div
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
                                        this.closest('[key~="user"]')
                                          .querySelector(
                                            ${`[name="users[${user.publicId}].userRole"][value="userRoleSystemAdministrator"]`},
                                          )
                                          .click();
                                      };
                                    `}"
                                  >
                                    System administrator
                                  </button>
                                  <button
                                    type="button"
                                    class="button button--rectangle button--transparent button--dropdown-menu"
                                    javascript="${javascript`
                                      this.onclick = () => {
                                        this.closest('[key~="user"]')
                                          .querySelector(
                                            ${`[name="users[${user.publicId}].userRole"][value="userRoleStaff"]`},
                                          )
                                          .click();
                                      };
                                    `}"
                                  >
                                    Staff
                                  </button>
                                  <button
                                    type="button"
                                    class="button button--rectangle button--transparent button--dropdown-menu"
                                    javascript="${javascript`
                                      this.onclick = () => {
                                        this.closest('[key~="user"]')
                                          .querySelector(
                                            ${`[name="users[${user.publicId}].userRole"][value="userRoleUser"]`},
                                          )
                                          .click();
                                      };
                                    `}"
                                  >
                                    User
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  class="button button--rectangle button--transparent"
                                  javascript="${javascript`
                                    radicallyStraightforward.popover({
                                      element: this,
                                      trigger: "click",
                                    });
                                  `}"
                                >
                                  Remove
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
                                      font-size: var(--font-size--0-75rem);
                                      line-height: var(
                                        --font-size--0-75rem--line-height
                                      );
                                      font-weight: var(--font-weight--600);
                                      color: light-dark(
                                        var(--color--red--5),
                                        var(--color--red--5)
                                      );
                                    `}"
                                  >
                                    <i
                                      class="bi bi-exclamation-triangle-fill"
                                    ></i
                                    > This action cannot be undone. The user
                                    will lose access to all their courses.
                                  </div>
                                  <div>
                                    <button
                                      type="button"
                                      class="button button--rectangle button--red"
                                      css="${css`
                                        font-size: var(--font-size--0-75rem);
                                        line-height: var(
                                          --font-size--0-75rem--line-height
                                        );
                                      `}"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          radicallyStraightforward.execute(
                                            this.closest(
                                              '[type~="form"]',
                                            ).insertAdjacentElement(
                                              "beforeend",
                                              radicallyStraightforward.stringToElement(
                                                ${html`
                                                  <input
                                                    type="hidden"
                                                    name="usersPublicIdsToRemove[]"
                                                    value="${user.publicId}"
                                                    javascript="${javascript`
                                                      this.isModified = true;
                                                    `}"
                                                  />
                                                `},
                                              ),
                                            ),
                                          );
                                          this.closest(
                                            '[key~="user"]',
                                          ).remove();
                                        };
                                      `}"
                                    >
                                      Remove user
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        `,
                      )}
                    `;
                  })()}
                  <div
                    css="${css`
                      font-size: var(--font-size--0-75rem);
                      line-height: var(--font-size--0-75rem--line-height);
                    `}"
                  >
                    <button
                      type="submit"
                      class="button button--rectangle button--blue"
                    >
                      Update users
                    </button>
                  </div>
                </div>
              </details>
              <details>
                <summary
                  class="button button--rectangle button--transparent"
                  css="${css` font-weight: var(--font-weight--500); `}"
                >
                  <span
                    css="${css`
                      display: inline-block;
                      transition-property: var(
                        --transition-property--transform
                      );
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
                  Courses
                </summary>
                <div
                  css="${css`
                    padding: var(--size--0-5rem) var(--size--0rem);
                    border-bottom: var(--border-width--1px) solid
                      light-dark(var(--color--slate--8), var(--color--slate--2));
                    display: flex;
                    flex-direction: column;
                    gap: var(--size--1rem);
                  `}"
                >
                  $${(() => {
                    const courses = application.database.all<{
                      id: number;
                      publicId: string;
                      name: string;
                      information: string | null;
                      courseState: "courseStateActive" | "courseStateArchived";
                      courseForumConversationsNextPublicId: number;
                    }>(sql`
                      select
                        "id",
                        "publicId",
                        "name",
                        "information",
                        "courseState",
                        "courseForumConversationsNextPublicId"
                      from
                        "courses"
                      order by
                        "courseState" = 'courseStateActive' desc,
                        "id" desc;
                    `);
                    return html`
                      <div
                        css="${css`
                          font-size: var(--font-size--0-75rem);
                          line-height: var(--font-size--0-75rem--line-height);
                          color: light-dark(
                            var(--color--slate--4),
                            var(--color--slate--6)
                          );
                        `}"
                      >
                        ${String(courses.length)}
                        course${courses.length === 1 ? "" : "s"} /
                        ${String(
                          courses.filter(
                            (course) =>
                              course.courseState === "courseStateActive",
                          ).length,
                        )}
                        active ·
                        ${String(
                          courses.filter(
                            (course) =>
                              course.courseState === "courseStateArchived",
                          ).length,
                        )}
                        archived
                      </div>
                      $${courses.map(
                        (course) => html`
                          <div
                            key="course ${course.publicId}"
                            css="${css`
                              display: flex;
                              flex-direction: column;
                              gap: var(--size--0-25rem);
                            `}"
                          >
                            <div>
                              <div>
                                <span
                                  css="${css`
                                    font-weight: var(--font-weight--500);
                                  `}"
                                  >${course.name}</span
                                >  $${typeof course.information === "string"
                                  ? html`
                                      <span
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
                                        ${course.information}
                                      </span>
                                    `
                                  : html``}
                              </div>
                              <div
                                css="${css`
                                  font-size: var(--font-size--0-75rem);
                                  line-height: var(
                                    --font-size--0-75rem--line-height
                                  );
                                  font-weight: var(--font-weight--600);
                                  color: light-dark(
                                    var(--color--slate--4),
                                    var(--color--slate--6)
                                  );
                                  display: flex;
                                  align-items: baseline;
                                  flex-wrap: wrap;
                                  column-gap: var(--size--1rem);
                                  row-gap: var(--size--0-5rem);
                                `}"
                              >
                                <div>
                                  <span
                                    css="${css`
                                      color: light-dark(
                                        var(--color--slate--5),
                                        var(--color--slate--5)
                                      );
                                    `}"
                                    >Participants:</span
                                  > $${String(
                                    application.database.get<{
                                      count: number;
                                    }>(sql`
                                      select
                                        count(*) as "count"
                                      from
                                        "courseParticipations"
                                      where
                                        "course" = ${course.id};
                                    `)!.count,
                                  )}
                                </div>
                                <div>
                                  <span
                                    css="${css`
                                      color: light-dark(
                                        var(--color--slate--5),
                                        var(--color--slate--5)
                                      );
                                    `}"
                                    >Forum conversations:</span
                                  > $${String(
                                    application.database.get<{
                                      count: number;
                                    }>(sql`
                                      select
                                        count(*) as "count"
                                      from
                                        "courseForumConversations"
                                      where
                                        "course" = ${course.id};
                                    `)!.count,
                                  )}
                                </div>
                                $${(() => {
                                  const mostRecentCourseForumConversationMessage =
                                    application.database.get<{
                                      createdAt: string;
                                    }>(sql`
                                      select
                                        "courseForumConversationMessages"."createdAt" as "createdAt"
                                      from
                                        "courseForumConversationMessages"
                                        join "courseForumConversations" on "courseForumConversationMessages"."courseForumConversation" = "courseForumConversations"."id"
                                        and "courseForumConversations"."course" = ${course.id}
                                      order by
                                        "courseForumConversationMessages"."createdAt" desc
                                      limit
                                        1;
                                    `);
                                  return mostRecentCourseForumConversationMessage !==
                                    undefined
                                    ? html`
                                        <div>
                                          <span
                                            css="${css`
                                              color: light-dark(
                                                var(--color--slate--5),
                                                var(--color--slate--5)
                                              );
                                            `}"
                                            >Most recent message:</span
                                          > <span
                                            javascript="${javascript`
                                              radicallyStraightforward.popover({
                                                element: this,
                                              });
                                            `}"
                                            >${utilities.capitalize(
                                              utilities.zonedDateTimeToRelativeTimeFormat(
                                                Temporal.Instant.from(
                                                  mostRecentCourseForumConversationMessage.createdAt,
                                                ).toZonedDateTimeISO(
                                                  request.state.userSession!
                                                    .timeZone,
                                                ),
                                              ),
                                            )}</span
                                          ><span type="popover"
                                            >${utilities.formatDateTime(
                                              Temporal.Instant.from(
                                                mostRecentCourseForumConversationMessage.createdAt,
                                              ).toZonedDateTimeISO(
                                                request.state.userSession!
                                                  .timeZone,
                                              ),
                                            )}</span
                                          >
                                        </div>
                                      `
                                    : html``;
                                })()}
                                $${course.courseState === "courseStateArchived"
                                  ? html`
                                      <div
                                        key="courseForumConversation--archived"
                                        css="${css`
                                          color: light-dark(
                                            var(--color--red--5),
                                            var(--color--red--5)
                                          );
                                        `}"
                                      >
                                        Archived
                                      </div>
                                    `
                                  : html``}
                              </div>
                            </div>
                          </div>
                        `,
                      )}
                    `;
                  })()}
                </div>
              </details>
            </div>
          `,
        }),
      );
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: "/system-settings/general-settings",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          userRolesWhoMayCreateCourses:
            "userRoleUser" | "userRoleStaff" | "userRoleSystemAdministrator";
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        request.state.systemSettings === undefined ||
        request.state.user === undefined ||
        request.state.user.userRole !== "userRoleSystemAdministrator"
      )
        return;
      if (
        request.body.userRolesWhoMayCreateCourses !== "userRoleUser" &&
        request.body.userRolesWhoMayCreateCourses !== "userRoleStaff" &&
        request.body.userRolesWhoMayCreateCourses !==
          "userRoleSystemAdministrator"
      )
        throw "validation";
      application.database.run(sql`
        update "systemSettings"
        set
          "userRolesWhoMayCreateCourses" = ${request.body
            .userRolesWhoMayCreateCourses}
        where
          "id" = ${request.state.user.id};
      `);
      response.setFlash!(html`
        <div class="flash--green">General settings updated successfully.</div>
      `);
      response.redirect!("/system-settings");
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: "/system-settings/users",
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          usersPublicIds: string[];
          [userRole: `users[${string}].userRole`]:
            "userRoleUser" | "userRoleStaff" | "userRoleSystemAdministrator";
          usersPublicIdsToRemove: string[];
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.systemSettings === undefined ||
        request.state.user === undefined ||
        request.state.user.userRole !== "userRoleSystemAdministrator"
      )
        return;
      request.body.usersPublicIds ??= [];
      request.body.usersPublicIdsToRemove ??= [];
      if (
        !Array.isArray(request.body.usersPublicIds) ||
        request.body.usersPublicIds.some(
          (userPublicId) =>
            typeof userPublicId !== "string" ||
            userPublicId.trim() === "" ||
            (request.body[`users[${userPublicId}].userRole`] !==
              "userRoleUser" &&
              request.body[`users[${userPublicId}].userRole`] !==
                "userRoleStaff" &&
              request.body[`users[${userPublicId}].userRole`] !==
                "userRoleSystemAdministrator"),
        ) ||
        !Array.isArray(request.body.usersPublicIdsToRemove) ||
        request.body.usersPublicIdsToRemove.some(
          (courseParticipationPublicId) =>
            typeof courseParticipationPublicId !== "string" ||
            courseParticipationPublicId.trim() === "",
        )
      )
        throw "validation";
      application.database.transaction(() => {
        for (const userPublicId of request.body.usersPublicIds!) {
          const user = application.database.get<{
            id: number;
            publicId: string;
          }>(sql`
            select
              "id",
              "publicId"
            from
              "users"
            where
              "publicId" = ${userPublicId};
          `);
          if (user === undefined) continue;
          application.database.run(sql`
            update "users"
            set
              "userRole" = ${request.body[`users[${user.publicId}].userRole`]!}
            where
              "id" = ${user.id};
          `);
        }
        for (const userPublicId of request.body.usersPublicIdsToRemove!) {
          const user = application.database.get<{
            id: number;
          }>(sql`
            select
              "id"
            from
              "users"
            where
              "publicId" = ${userPublicId};
          `);
          if (user === undefined) continue;
          application.database.run(sql`
            update "users"
            set
              "mostRecentlyVisitedCourseParticipation" = null
            where
              "id" = ${user.id};
          `);
          for (const courseParticipation of application.database.all<{
            id: number;
          }>(sql`
            select
              "id"
            from
              "courseParticipations"
            where
              "user" = ${user.id}
            order by
              "id" asc;
          `)) {
            application.database.run(sql`
              delete from "courseForumConversationParticipations"
              where
                "courseParticipation" = ${courseParticipation.id};
            `);
            application.database.run(sql`
              delete from "courseForumConversationMessageDrafts"
              where
                "createdByCourseParticipation" = ${courseParticipation.id};
            `);
            application.database.run(sql`
              update "courseForumConversationMessages"
              set
                "createdByCourseParticipation" = null
              where
                "createdByCourseParticipation" = ${courseParticipation.id};
            `);
            application.database.run(sql`
              update "courseForumConversationMessageViews"
              set
                "courseParticipation" = null
              where
                "courseParticipation" = ${courseParticipation.id};
            `);
            application.database.run(sql`
              update "courseForumConversationMessageLikes"
              set
                "courseParticipation" = null
              where
                "courseParticipation" = ${courseParticipation.id};
            `);
            application.database.run(sql`
              delete from "courseForumConversationMessageEmailNotificationReplyTokens"
              where
                "courseParticipation" = ${courseParticipation.id};
            `);
            for (const courseAIChat of application.database.all<{ id: number }>(
              sql`
                select
                  "id"
                from
                  "courseAIChats"
                where
                  "courseParticipation" = ${courseParticipation.id};
              `,
            )) {
              application.database.run(sql`
                delete from "courseAIChatMessages"
                where
                  "courseAIChat" = ${courseAIChat.id};
              `);
              application.database.run(sql`
                delete from "courseAIChats"
                where
                  "id" = ${courseAIChat.id};
              `);
            }

            application.database.run(sql`
              delete from "courseParticipations"
              where
                "id" = ${courseParticipation.id};
            `);
          }
          application.database.run(sql`
            delete from "userSessions"
            where
              "user" = ${user.id};
          `);
          application.database.run(sql`
            delete from "users"
            where
              "id" = ${user.id};
          `);
        }
      });
      response.setFlash!(html`
        <div class="flash--green">Users updated successfully.</div>
      `);
      response.redirect!("/system-settings");
    },
  });
};
