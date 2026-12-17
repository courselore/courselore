import path from "node:path";
import fs from "node:fs/promises";
import * as serverTypes from "radically-straightforward/server";
import * as node from "radically-straightforward/node";
import * as cryptography from "radically-straightforward/cryptography";
import sql from "radically-straightforward/sqlite";
import html, { HTML } from "radically-straightforward/html";
import css from "radically-straightforward/css";
import javascript from "radically-straightforward/javascript";
import * as utilities from "radically-straightforward/utilities";
import cryptoRandomString from "crypto-random-string";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";
import sharp from "sharp";
import { Application } from "./application.mjs";

export type ApplicationUsers = {
  partials: {
    userAvatar: ({
      user,
      onlineIndicator,
      size,
    }: {
      user:
        | {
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
          }
        | "courseParticipationDeleted"
        | "anonymous"
        | "courseAI";
      onlineIndicator?: boolean;
      size?: 6 | 9;
    }) => HTML;
  };
};

export default async (application: Application): Promise<void> => {
  application.webServer?.push({
    method: "GET",
    pathname: "/",
    handler: (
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
        request.state.user === undefined
      )
        return;
      const courseParticipation = application.database.get<{
        course: number;
      }>(
        sql`
          select "course"
          from "courseParticipations"
          ${
            typeof request.state.user.mostRecentlyVisitedCourseParticipation ===
            "number"
              ? sql`
                  where "id" = ${request.state.user.mostRecentlyVisitedCourseParticipation}
                `
              : sql`
                  where "user" = ${request.state.user.id}
                  order by "id" desc
                  limit 1
                `
          };
        `,
      );
      if (courseParticipation !== undefined) {
        const course = application.database.get<{
          publicId: string;
        }>(
          sql`
            select "publicId"
            from "courses"
            where "id" = ${courseParticipation.course};
          `,
        );
        if (course === undefined) throw new Error();
        if (!request.liveConnection)
          response.redirect!(`/courses/${course.publicId}`);
        return;
      }
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Welcome to Courselore! · Courselore</title>`,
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
                Welcome to Courselore!
              </div>
              <div
                css="${css`
                  display: flex;
                  flex-direction: column;
                  gap: var(--size--1rem);
                `}"
              >
                $${
                  (request.state.systemSettings.userRolesWhoMayCreateCourses ===
                    "userRoleUser" &&
                    (request.state.user.userRole === "userRoleUser" ||
                      request.state.user.userRole === "userRoleStaff" ||
                      request.state.user.userRole ===
                        "userRoleSystemAdministrator")) ||
                  (request.state.systemSettings.userRolesWhoMayCreateCourses ===
                    "userRoleStaff" &&
                    (request.state.user.userRole === "userRoleStaff" ||
                      request.state.user.userRole ===
                        "userRoleSystemAdministrator")) ||
                  (request.state.systemSettings.userRolesWhoMayCreateCourses ===
                    "userRoleSystemAdministrator" &&
                    request.state.user.userRole ===
                      "userRoleSystemAdministrator")
                    ? html`
                        <div>
                          <a
                            href="/courses/new"
                            class="button button--rectangle button--blue"
                            >Create a new course</a
                          >
                        </div>
                      `
                    : html``
                }
                <div>
                  <button
                    type="button"
                    class="button button--rectangle button--transparent"
                    javascript="${javascript`
                      radicallyStraightforward.popover({ element: this, trigger: "click" });
                    `}"
                  >
                    Join an existing course
                  </button>
                  <div type="popover">
                    To join an existing course you must receive an invitation
                    from the instructors, either via an invitation link or via
                    email.
                  </div>
                </div>
              </div>
            </div>
          `,
        }),
      );
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: "/settings",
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
      if (request.state.user === undefined) return;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>User settings · Courselore</title>`,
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
                User settings
              </div>
              <details>
                <summary
                  class="button button--rectangle button--transparent"
                  css="${css`
                    font-weight: var(--font-weight--500);
                  `}"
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
                  action="/settings/general-settings"
                  enctype="multipart/form-data"
                  css="${css`
                    padding: var(--size--0-5rem) var(--size--0rem);
                    border-bottom: var(--border-width--1px) solid
                      light-dark(
                        var(--color--slate--8),
                        var(--color--slate--2)
                      );
                    display: flex;
                    flex-direction: column;
                    gap: var(--size--1rem);
                  `}"
                  javascript="${javascript`
                    this.onsubmit = () => {
                      delete this.querySelector('[key~="userAvatar--withAvatarImage"]').morph;
                      this.querySelector('[name="avatarImage"]').value = "";
                    };
                  `}"
                >
                  <label>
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
                      Name
                    </div>
                    <div
                      css="${css`
                        display: flex;
                      `}"
                    >
                      <input
                        type="text"
                        name="name"
                        value="${request.state.user.name}"
                        required
                        maxlength="2000"
                        class="input--text"
                        css="${css`
                          flex: 1;
                        `}"
                      />
                    </div>
                  </label>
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
                      Avatar
                    </div>
                    <div
                      css="${css`
                        display: flex;
                        flex-direction: column;
                        gap: var(--size--0-375rem);
                      `}"
                    >
                      <div
                        key="userAvatar--withoutAvatarImage"
                        $${
                          typeof request.state.user.avatarImage === "string"
                            ? html`hidden`
                            : html``
                        }
                      >
                        $${application.partials.userAvatar({
                          user: { ...request.state.user, avatarImage: null },
                          onlineIndicator: false,
                          size: 9,
                        })}
                      </div>
                      <div
                        key="userAvatar--withAvatarImage"
                        $${
                          request.state.user.avatarImage === null
                            ? html`hidden`
                            : html``
                        }
                        javascript="${javascript`
                          this.morph = false;
                        `}"
                      >
                        $${application.partials.userAvatar({
                          user: {
                            ...request.state.user,
                            avatarImage: request.state.user.avatarImage ?? "",
                          },
                          onlineIndicator: false,
                          size: 9,
                        })}
                      </div>
                      <div
                        css="${css`
                          font-size: var(--font-size--0-75rem);
                          line-height: var(--font-size--0-75rem--line-height);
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
                        <label
                          class="button button--rectangle button--transparent"
                        >
                          <input
                            type="file"
                            name="avatarImage"
                            accept="image/jpeg, image/png"
                            hidden
                            javascript="${javascript`
                              this.oninput = async () => {
                                if (this.files.length !== 1) return;
                                const image = await new Promise((resolve) => {
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    resolve(reader.result);
                                  };
                                  reader.readAsDataURL(this.files[0]);
                                });
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--withoutAvatarImage"]').hidden = true;
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--withAvatarImage"]').hidden = false;
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--withAvatarImage"] img').setAttribute("src", image);
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--add"]').hidden = true;
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--change"]').hidden = false;
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--remove"]').hidden = false;
                                this.closest('[type~="form"]').querySelector('[name="avatarImage--remove"]').checked = false;
                              };
                            `}"
                          />
                          <div
                            key="userAvatar--add"
                            $${
                              typeof request.state.user.avatarImage === "string"
                                ? html`hidden`
                                : html``
                            }
                          >
                            Add
                          </div>
                          <div
                            key="userAvatar--change"
                            $${
                              request.state.user.avatarImage === null
                                ? html`hidden`
                                : html``
                            }
                          >
                            Change
                          </div>
                        </label>
                        <label
                          key="userAvatar--remove"
                          $${
                            request.state.user.avatarImage === null
                              ? html`hidden`
                              : html``
                          }
                          class="button button--rectangle button--transparent"
                        >
                          <input
                            type="checkbox"
                            name="avatarImage--remove"
                            hidden
                            javascript="${javascript`
                              this.oninput = () => {
                                if (!this.checked) return;
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--withoutAvatarImage"]').hidden = false;
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--withAvatarImage"]').hidden = true;
                                this.closest('[type~="form"]').querySelector('[name="avatarImage"]').value = "";
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--add"]').hidden = false;
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--change"]').hidden = true;
                                this.closest('[type~="form"]').querySelector('[key~="userAvatar--remove"]').hidden = true;
                              };
                            `}"
                          />
                          Remove
                        </label>
                      </div>
                    </div>
                  </div>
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
                      Dark mode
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
                          name="darkMode"
                          value="userDarkModeSystem"
                          $${
                            request.state.user.darkMode === "userDarkModeSystem"
                              ? html`checked`
                              : html``
                          }
                          class="input--radio"
                        />  System
                      </label>
                      <label
                        class="button button--rectangle button--transparent"
                      >
                        <input
                          type="radio"
                          name="darkMode"
                          value="userDarkModeLight"
                          $${
                            request.state.user.darkMode === "userDarkModeLight"
                              ? html`checked`
                              : html``
                          }
                          class="input--radio"
                        />  Light
                      </label>
                      <label
                        class="button button--rectangle button--transparent"
                      >
                        <input
                          type="radio"
                          name="darkMode"
                          value="userDarkModeDark"
                          $${
                            request.state.user.darkMode === "userDarkModeDark"
                              ? html`checked`
                              : html``
                          }
                          class="input--radio"
                        />  Dark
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
              $${
                typeof request.state.user.passwordPasswordHash === "string"
                  ? html`
                      <details>
                        <summary
                          class="button button--rectangle button--transparent"
                          css="${css`
                            font-weight: var(--font-weight--500);
                          `}"
                        >
                          <span
                            css="${css`
                              display: inline-block;
                              transition-property: var(
                                --transition-property--transform
                              );
                              transition-duration: var(
                                --transition-duration--150ms
                              );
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
                          Authentication
                        </summary>
                        <div
                          css="${css`
                            padding: var(--size--0-5rem) var(--size--0rem);
                            display: flex;
                            flex-direction: column;
                            gap: var(--size--0-5rem);
                          `}"
                        >
                          <details>
                            <summary
                              class="button button--rectangle button--transparent"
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
                              `}"
                            >
                              <span
                                css="${css`
                                  display: inline-block;
                                  transition-property: var(
                                    --transition-property--transform
                                  );
                                  transition-duration: var(
                                    --transition-duration--150ms
                                  );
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
                              Email address
                            </summary>
                            <div
                              type="form"
                              method="PATCH"
                              action="/settings/email-address"
                              css="${css`
                                padding: var(--size--0-5rem) var(--size--0rem);
                                border-bottom: var(--border-width--1px) solid
                                  light-dark(
                                    var(--color--slate--8),
                                    var(--color--slate--2)
                                  );
                                display: flex;
                                flex-direction: column;
                                gap: var(--size--1rem);
                              `}"
                              javascript="${javascript`
                                this.onsubmit = () => {
                                  radicallyStraightforward.reset(this);
                                };
                              `}"
                            >
                              <label>
                                <div
                                  css="${css`
                                    font-size: var(--font-size--0-75rem);
                                    line-height: var(
                                      --font-size--0-75rem--line-height
                                    );
                                    font-weight: var(--font-weight--600);
                                    color: light-dark(
                                      var(--color--slate--5),
                                      var(--color--slate--5)
                                    );
                                  `}"
                                >
                                  Current email address
                                </div>
                                <div
                                  css="${css`
                                    display: flex;
                                  `}"
                                >
                                  <input
                                    type="text"
                                    value="${request.state.user.email}"
                                    readonly
                                    class="input--text"
                                    css="${css`
                                      flex: 1;
                                      font-family:
                                        "Roboto Mono Variable",
                                        var(--font-family--monospace);
                                    `}"
                                    javascript="${javascript`
                                      this.onclick = () => {
                                        this.select();
                                      };
                                    `}"
                                  />
                                </div>
                              </label>
                              <label>
                                <div
                                  css="${css`
                                    font-size: var(--font-size--0-75rem);
                                    line-height: var(
                                      --font-size--0-75rem--line-height
                                    );
                                    font-weight: var(--font-weight--600);
                                    color: light-dark(
                                      var(--color--slate--5),
                                      var(--color--slate--5)
                                    );
                                  `}"
                                >
                                  New email address
                                </div>
                                <div
                                  css="${css`
                                    display: flex;
                                  `}"
                                >
                                  <input
                                    type="email"
                                    name="email"
                                    required
                                    maxlength="2000"
                                    class="input--text"
                                    css="${css`
                                      flex: 1;
                                      font-family:
                                        "Roboto Mono Variable",
                                        var(--font-family--monospace);
                                    `}"
                                    javascript="${javascript`
                                      this.onvalidate = () => {
                                        if (this.value === ${request.state.user.email})
                                          throw new radicallyStraightforward.ValidationError("“New email address” cannot be the same as “Current email address”.");
                                      };
                                    `}"
                                  />
                                </div>
                              </label>
                              <div
                                css="${css`
                                  font-size: var(--font-size--0-75rem);
                                  line-height: var(
                                    --font-size--0-75rem--line-height
                                  );
                                `}"
                              >
                                <button
                                  type="submit"
                                  class="button button--rectangle button--blue"
                                >
                                  Change email address
                                </button>
                              </div>
                            </div>
                          </details>
                          <details>
                            <summary
                              class="button button--rectangle button--transparent"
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
                              `}"
                            >
                              <span
                                css="${css`
                                  display: inline-block;
                                  transition-property: var(
                                    --transition-property--transform
                                  );
                                  transition-duration: var(
                                    --transition-duration--150ms
                                  );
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
                              Password
                            </summary>
                            <div
                              type="form"
                              method="PATCH"
                              action="/settings/password"
                              css="${css`
                                padding: var(--size--0-5rem) var(--size--0rem);
                                border-bottom: var(--border-width--1px) solid
                                  light-dark(
                                    var(--color--slate--8),
                                    var(--color--slate--2)
                                  );
                                display: flex;
                                flex-direction: column;
                                gap: var(--size--1rem);
                              `}"
                              javascript="${javascript`
                                this.onsubmit = () => {
                                  radicallyStraightforward.reset(this);
                                };
                              `}"
                            >
                              <label>
                                <div
                                  css="${css`
                                    font-size: var(--font-size--0-75rem);
                                    line-height: var(
                                      --font-size--0-75rem--line-height
                                    );
                                    font-weight: var(--font-weight--600);
                                    color: light-dark(
                                      var(--color--slate--5),
                                      var(--color--slate--5)
                                    );
                                  `}"
                                >
                                  Current password
                                </div>
                                <div
                                  css="${css`
                                    display: flex;
                                  `}"
                                >
                                  <input
                                    type="password"
                                    name="currentPassword"
                                    required
                                    minlength="8"
                                    maxlength="2000"
                                    class="input--text"
                                    css="${css`
                                      flex: 1;
                                    `}"
                                  />
                                </div>
                              </label>
                              <label>
                                <div
                                  css="${css`
                                    font-size: var(--font-size--0-75rem);
                                    line-height: var(
                                      --font-size--0-75rem--line-height
                                    );
                                    font-weight: var(--font-weight--600);
                                    color: light-dark(
                                      var(--color--slate--5),
                                      var(--color--slate--5)
                                    );
                                  `}"
                                >
                                  New password
                                </div>
                                <div
                                  css="${css`
                                    display: flex;
                                  `}"
                                >
                                  <input
                                    type="password"
                                    name="newPassword"
                                    required
                                    minlength="8"
                                    maxlength="2000"
                                    class="input--text"
                                    css="${css`
                                      flex: 1;
                                    `}"
                                    javascript="${javascript`
                                      this.onvalidate = () => {
                                        if (this.value === this.closest('[type~="form"]').querySelector('[name="currentPassword"]').value)
                                          throw new radicallyStraightforward.ValidationError("“New password” cannot be the same as “Current password”.");
                                      };
                                    `}"
                                  />
                                </div>
                              </label>
                              <label>
                                <div
                                  css="${css`
                                    font-size: var(--font-size--0-75rem);
                                    line-height: var(
                                      --font-size--0-75rem--line-height
                                    );
                                    font-weight: var(--font-weight--600);
                                    color: light-dark(
                                      var(--color--slate--5),
                                      var(--color--slate--5)
                                    );
                                  `}"
                                >
                                  New password confirmation
                                </div>
                                <div
                                  css="${css`
                                    display: flex;
                                  `}"
                                >
                                  <input
                                    type="password"
                                    required
                                    class="input--text"
                                    css="${css`
                                      flex: 1;
                                    `}"
                                    javascript="${javascript`
                                      this.onvalidate = () => {
                                        if (this.value !== this.closest('[type~="form"]').querySelector('[name="newPassword"]').value)
                                          throw new radicallyStraightforward.ValidationError("“New password” and “New password confirmation” don’t match.");
                                      };
                                    `}"
                                  />
                                </div>
                              </label>
                              <div
                                css="${css`
                                  font-size: var(--font-size--0-75rem);
                                  line-height: var(
                                    --font-size--0-75rem--line-height
                                  );
                                `}"
                              >
                                <button
                                  type="submit"
                                  class="button button--rectangle button--blue"
                                >
                                  Change password
                                </button>
                              </div>
                            </div>
                          </details>
                          <details>
                            <summary
                              class="button button--rectangle button--transparent"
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
                              `}"
                            >
                              <span
                                css="${css`
                                  display: inline-block;
                                  transition-property: var(
                                    --transition-property--transform
                                  );
                                  transition-duration: var(
                                    --transition-duration--150ms
                                  );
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
                              Two-factor authentication
                            </summary>
                            $${
                              Boolean(
                                request.state.user
                                  .twoFactorAuthenticationEnabled,
                              ) === false
                                ? html`
                                    <div
                                      type="form"
                                      method="POST"
                                      action="/settings/two-factor-authentication"
                                      css="${css`
                                        padding: var(--size--0-5rem) var(--size--0rem);
                                        border-bottom: var(--border-width--1px)
                                          solid
                                          light-dark(
                                            var(--color--slate--8),
                                            var(--color--slate--2)
                                          );
                                        display: flex;
                                        flex-direction: column;
                                        gap: var(--size--1rem);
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
                                        Two-factor authentication is disabled.
                                      </div>
                                      <div
                                        css="${css`
                                          font-size: var(--font-size--0-75rem);
                                          line-height: var(
                                            --font-size--0-75rem--line-height
                                          );
                                        `}"
                                      >
                                        <button
                                          type="submit"
                                          class="button button--rectangle button--blue"
                                        >
                                          Enable two-factor authentication
                                        </button>
                                      </div>
                                    </div>
                                  `
                                : html`
                                    <div
                                      type="form"
                                      method="DELETE"
                                      action="/settings/two-factor-authentication"
                                      css="${css`
                                        padding: var(--size--0-5rem) var(--size--0rem);
                                        border-bottom: var(--border-width--1px)
                                          solid
                                          light-dark(
                                            var(--color--slate--8),
                                            var(--color--slate--2)
                                          );
                                        display: flex;
                                        flex-direction: column;
                                        gap: var(--size--1rem);
                                      `}"
                                      javascript="${javascript`
                                        this.onsubmit = () => {
                                          radicallyStraightforward.reset(this);
                                        };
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
                                            var(--color--green--5),
                                            var(--color--green--5)
                                          );
                                        `}"
                                      >
                                        Two-factor authentication is enabled.
                                      </div>
                                      <label>
                                        <div
                                          css="${css`
                                            font-size: var(
                                              --font-size--0-75rem
                                            );
                                            line-height: var(
                                              --font-size--0-75rem--line-height
                                            );
                                            font-weight: var(
                                              --font-weight--600
                                            );
                                            color: light-dark(
                                              var(--color--slate--5),
                                              var(--color--slate--5)
                                            );
                                          `}"
                                        >
                                          Password confirmation
                                        </div>
                                        <div
                                          css="${css`
                                            display: flex;
                                          `}"
                                        >
                                          <input
                                            type="password"
                                            name="passwordConfirmation"
                                            required
                                            minlength="8"
                                            maxlength="2000"
                                            class="input--text"
                                            css="${css`
                                              flex: 1;
                                            `}"
                                          />
                                        </div>
                                      </label>
                                      <div
                                        key="twoFactorAuthenticationCode"
                                        css="${css`
                                          display: flex;
                                          flex-direction: column;
                                          gap: var(--size--0-25rem);
                                        `}"
                                      >
                                        <label>
                                          <div
                                            css="${css`
                                              font-size: var(
                                                --font-size--0-75rem
                                              );
                                              line-height: var(
                                                --font-size--0-75rem--line-height
                                              );
                                              font-weight: var(
                                                --font-weight--600
                                              );
                                              color: light-dark(
                                                var(--color--slate--5),
                                                var(--color--slate--5)
                                              );
                                            `}"
                                          >
                                            Two-factor authentication code
                                          </div>
                                          <div
                                            css="${css`
                                              display: flex;
                                            `}"
                                          >
                                            <input
                                              type="text"
                                              inputmode="numeric"
                                              name="twoFactorAuthenticationCode"
                                              required
                                              minlength="6"
                                              class="input--text"
                                              css="${css`
                                                flex: 1;
                                              `}"
                                            />
                                          </div>
                                        </label>
                                        <div
                                          css="${css`
                                            font-size: var(
                                              --font-size--0-75rem
                                            );
                                            line-height: var(
                                              --font-size--0-75rem--line-height
                                            );
                                            font-weight: var(
                                              --font-weight--600
                                            );
                                            color: light-dark(
                                              var(--color--slate--4),
                                              var(--color--slate--6)
                                            );
                                          `}"
                                        >
                                          <button
                                            type="button"
                                            class="button button--rectangle button--transparent"
                                            javascript="${javascript`
                                              this.onclick = () => {
                                                this.closest('[type~="form"]').querySelector('[key~="twoFactorAuthenticationCode"]').hidden = true;
                                                this.closest('[type~="form"]').querySelector('[name="twoFactorAuthenticationCode"]').disabled = true;
                                                this.closest('[type~="form"]').querySelector('[key~="twoFactorAuthenticationRecoveryCode"]').hidden = false;
                                                this.closest('[type~="form"]').querySelector('[name="twoFactorAuthenticationRecoveryCode"]').disabled = false;
                                              };
                                            `}"
                                          >
                                            Use two-factor authentication
                                            recovery code instead
                                          </button>
                                        </div>
                                      </div>
                                      <div
                                        key="twoFactorAuthenticationRecoveryCode"
                                        hidden
                                        css="${css`
                                          display: flex;
                                          flex-direction: column;
                                          gap: var(--size--0-25rem);
                                        `}"
                                      >
                                        <label>
                                          <div
                                            css="${css`
                                              font-size: var(
                                                --font-size--0-75rem
                                              );
                                              line-height: var(
                                                --font-size--0-75rem--line-height
                                              );
                                              font-weight: var(
                                                --font-weight--600
                                              );
                                              color: light-dark(
                                                var(--color--slate--5),
                                                var(--color--slate--5)
                                              );
                                            `}"
                                          >
                                            Two-factor authentication recovery
                                            code
                                          </div>
                                          <div
                                            css="${css`
                                              display: flex;
                                            `}"
                                          >
                                            <input
                                              type="text"
                                              inputmode="numeric"
                                              name="twoFactorAuthenticationRecoveryCode"
                                              required
                                              minlength="10"
                                              disabled
                                              class="input--text"
                                              css="${css`
                                                flex: 1;
                                              `}"
                                            />
                                          </div>
                                        </label>
                                        <div
                                          css="${css`
                                            font-size: var(
                                              --font-size--0-75rem
                                            );
                                            line-height: var(
                                              --font-size--0-75rem--line-height
                                            );
                                            color: light-dark(
                                              var(--color--slate--4),
                                              var(--color--slate--6)
                                            );
                                          `}"
                                        >
                                          The recovery codes have been shown to
                                          you when you enabled two-factor
                                          authentication. Ten recovery codes
                                          have been shown, and you may use any
                                          one of them above.
                                        </div>
                                        <div
                                          css="${css`
                                            font-size: var(
                                              --font-size--0-75rem
                                            );
                                            line-height: var(
                                              --font-size--0-75rem--line-height
                                            );
                                            font-weight: var(
                                              --font-weight--600
                                            );
                                            color: light-dark(
                                              var(--color--slate--4),
                                              var(--color--slate--6)
                                            );
                                          `}"
                                        >
                                          <button
                                            type="button"
                                            class="button button--rectangle button--transparent"
                                            javascript="${javascript`
                                              this.onclick = () => {
                                                this.closest('[type~="form"]').querySelector('[key~="twoFactorAuthenticationCode"]').hidden = false;
                                                this.closest('[type~="form"]').querySelector('[name="twoFactorAuthenticationCode"]').disabled = false;
                                                this.closest('[type~="form"]').querySelector('[key~="twoFactorAuthenticationRecoveryCode"]').hidden = true;
                                                this.closest('[type~="form"]').querySelector('[name="twoFactorAuthenticationRecoveryCode"]').disabled = true;
                                              };
                                            `}"
                                          >
                                            Use two-factor authentication code
                                            instead
                                          </button>
                                        </div>
                                      </div>
                                      <div
                                        css="${css`
                                          font-size: var(--font-size--0-75rem);
                                          line-height: var(
                                            --font-size--0-75rem--line-height
                                          );
                                        `}"
                                      >
                                        <button
                                          type="submit"
                                          class="button button--rectangle button--blue"
                                        >
                                          Disable two-factor authentication
                                        </button>
                                      </div>
                                    </div>
                                  `
                            }
                          </details>
                        </div>
                      </details>
                    `
                  : html``
              }
              <details>
                <summary
                  class="button button--rectangle button--transparent"
                  css="${css`
                    font-weight: var(--font-weight--500);
                  `}"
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
                  Email notifications
                </summary>
                <div
                  type="form"
                  method="PATCH"
                  action="/settings/email-notifications"
                  css="${css`
                    padding: var(--size--0-5rem) var(--size--0rem);
                    border-bottom: var(--border-width--1px) solid
                      light-dark(
                        var(--color--slate--8),
                        var(--color--slate--2)
                      );
                    display: flex;
                    flex-direction: column;
                    gap: var(--size--1rem);
                  `}"
                >
                  <div
                    css="${css`
                      display: flex;
                      flex-direction: column;
                      gap: var(--size--0-5rem);
                    `}"
                  >
                    <label class="button button--rectangle button--transparent">
                      <input
                        type="checkbox"
                        name="emailNotificationsForCourseForumForAllMessages"
                        $${
                          Boolean(
                            request.state.user
                              .emailNotificationsForCourseForumForAllMessages,
                          )
                            ? html`checked`
                            : html``
                        }
                        class="input--checkbox"
                        javascript="${javascript`
                          this.oninput = () => {
                            if (this.checked)
                              for (const element of this.closest('[type~="form"]').querySelectorAll("input"))
                                element.checked = true;
                          };
                        `}"
                      />  Email notifications for all forum messages
                    </label>
                    <label class="button button--rectangle button--transparent">
                      <input
                        type="checkbox"
                        name="emailNotificationsForCourseForumForMessagesIncludingAMention"
                        $${
                          Boolean(
                            request.state.user
                              .emailNotificationsForCourseForumForMessagesIncludingAMention,
                          )
                            ? html`checked`
                            : html``
                        }
                        class="input--checkbox"
                        javascript="${javascript`
                          this.oninput = () => {
                            if (!this.checked)
                              this.closest('[type~="form"]').querySelector('[name="emailNotificationsForCourseForumForAllMessages"]').checked = false;
                          };
                        `}"
                      />  Email notifications for forum messages including a
                      <strong
                        css="${css`
                          font-weight: var(--font-weight--500);
                        `}"
                        >@mention</strong
                      >
                    </label>
                    <label class="button button--rectangle button--transparent">
                      <input
                        type="checkbox"
                        name="emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated"
                        $${
                          Boolean(
                            request.state.user
                              .emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated,
                          )
                            ? html`checked`
                            : html``
                        }
                        class="input--checkbox"
                        javascript="${javascript`
                          this.oninput = () => {
                            if (!this.checked)
                              this.closest('[type~="form"]').querySelector('[name="emailNotificationsForCourseForumForAllMessages"]').checked = false;
                            else
                              this.closest('[type~="form"]').querySelector('[name="emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted"]').checked = true;
                          };
                        `}"
                      />  Email notifications for forum messages in
                      conversations in which you participated
                    </label>
                    <label class="button button--rectangle button--transparent">
                      <input
                        type="checkbox"
                        name="emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted"
                        $${
                          Boolean(
                            request.state.user
                              .emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted,
                          )
                            ? html`checked`
                            : html``
                        }
                        class="input--checkbox"
                        javascript="${javascript`
                          this.oninput = () => {
                            if (!this.checked) {
                              this.closest('[type~="form"]').querySelector('[name="emailNotificationsForCourseForumForAllMessages"]').checked = false;
                              this.closest('[type~="form"]').querySelector('[name="emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated"]').checked = false;
                            }
                          };
                        `}"
                      />  Email notifications for forum messages in
                      conversations that you started
                    </label>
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
                      You always receive email notifications for instructors
                      announcements and you may not opt out of them.
                    </div>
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
                      Update email notifications
                    </button>
                  </div>
                </div>
              </details>
              <details>
                <summary
                  class="button button--rectangle button--transparent"
                  css="${css`
                    font-weight: var(--font-weight--500);
                  `}"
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
                  Course AI provider
                </summary>
                <div
                  type="form"
                  method="PATCH"
                  action="/settings/course-ai-provider"
                  css="${css`
                    padding: var(--size--0-5rem) var(--size--0rem);
                    border-bottom: var(--border-width--1px) solid
                      light-dark(
                        var(--color--slate--8),
                        var(--color--slate--2)
                      );
                    display: flex;
                    flex-direction: column;
                    gap: var(--size--1rem);
                  `}"
                  javascript="${javascript`
                    this.onsubmit = () => {
                      this.querySelector('[name="courseAIProviderAPIKey"]').value = "";
                    };
                  `}"
                >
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
                    Bring your own LLM API key for all your courses that have
                    Course AI enabled.
                  </div>
                  <label class="button button--rectangle button--transparent">
                    <input
                      type="checkbox"
                      name="courseAIProviderEnabled"
                      $${
                        typeof request.state.user.courseAIProviderType ===
                        "string"
                          ? html`checked`
                          : html``
                      }
                      class="input--checkbox"
                      javascript="${javascript`
                        this.oninput = () => {
                          if (this.checked) {
                            this.closest('[type="form"]').querySelector('[key~="courseAIProviderType"]').removeAttribute("disabled");
                            this.closest('[type="form"]').querySelector('[key~="courseAIProviderType"]').removeAttribute("hidden");
                            this.closest('[type="form"]').querySelector('[name="courseAIProviderAPIKey"]').closest("label").removeAttribute("disabled");
                            this.closest('[type="form"]').querySelector('[name="courseAIProviderAPIKey"]').closest("label").removeAttribute("hidden");
                            if (this.closest('[type="form"]').querySelector('[name="courseAIProviderType"]:checked').value === "openAICompatible") {
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").removeAttribute("disabled");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").removeAttribute("hidden");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").removeAttribute("disabled");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").removeAttribute("hidden");
                            }
                          } else {
                            this.closest('[type="form"]').querySelector('[key~="courseAIProviderType"]').setAttribute("disabled", "");
                            this.closest('[type="form"]').querySelector('[key~="courseAIProviderType"]').setAttribute("hidden", "");
                            this.closest('[type="form"]').querySelector('[name="courseAIProviderAPIKey"]').closest("label").setAttribute("disabled", "");
                            this.closest('[type="form"]').querySelector('[name="courseAIProviderAPIKey"]').closest("label").setAttribute("hidden", "");
                            this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").setAttribute("disabled", "");
                            this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").setAttribute("hidden", "");
                            this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").setAttribute("disabled", "");
                            this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").setAttribute("hidden", "");
                          }
                        };
                      `}"
                    />
                    Enable
                  </label>
                  <div
                    key="courseAIProviderType"
                    css="${css`
                      display: flex;
                      flex-direction: column;
                      gap: var(--size--0-25rem);
                    `}"
                    $${typeof request.state.user.courseAIProviderType !== "string" ? html`disabled hidden` : html``}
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
                      Provider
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
                          name="courseAIProviderType"
                          value="openAI"
                          $${
                            request.state.user.courseAIProviderType === null ||
                            request.state.user.courseAIProviderType === "openAI"
                              ? html`checked`
                              : html``
                          }
                          required
                          class="input--radio"
                          javascript="${javascript`
                            this.oninput = () => {
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").setAttribute("disabled", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").setAttribute("hidden", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").setAttribute("disabled", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").setAttribute("hidden", "");
                            };
                          `}"
                        />  OpenAI
                      </label>
                      <label
                        class="button button--rectangle button--transparent"
                      >
                        <input
                          type="radio"
                          name="courseAIProviderType"
                          value="anthropic"
                          $${
                            request.state.user.courseAIProviderType ===
                            "anthropic"
                              ? html`checked`
                              : html``
                          }
                          required
                          class="input--radio"
                          javascript="${javascript`
                            this.oninput = () => {
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").setAttribute("disabled", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").setAttribute("hidden", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").setAttribute("disabled", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").setAttribute("hidden", "");
                            };
                          `}"
                        />  Anthropic
                      </label>
                      <label
                        class="button button--rectangle button--transparent"
                      >
                        <input
                          type="radio"
                          name="courseAIProviderType"
                          value="google"
                          $${
                            request.state.user.courseAIProviderType === "google"
                              ? html`checked`
                              : html``
                          }
                          required
                          class="input--radio"
                          javascript="${javascript`
                            this.oninput = () => {
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").setAttribute("disabled", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").setAttribute("hidden", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").setAttribute("disabled", "");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").setAttribute("hidden", "");
                            };
                          `}"
                        />  Google
                      </label>
                      <label
                        class="button button--rectangle button--transparent"
                      >
                        <input
                          type="radio"
                          name="courseAIProviderType"
                          value="openAICompatible"
                          $${
                            request.state.user.courseAIProviderType ===
                            "openAICompatible"
                              ? html`checked`
                              : html``
                          }
                          required
                          class="input--radio"
                          javascript="${javascript`
                            this.oninput = () => {
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").removeAttribute("disabled");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderBaseURL"]').closest("label").removeAttribute("hidden");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").removeAttribute("disabled");
                              this.closest('[type="form"]').querySelector('[name="courseAIProviderModel"]').closest("label").removeAttribute("hidden");
                            };
                          `}"
                        />  OpenAI Compatible
                      </label>
                    </form>
                  </div>
                  <label
                    $${typeof request.state.user.courseAIProviderAPIKeyEncrypted !== "string" ? html`disabled hidden` : html``}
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
                      API key
                    </div>
                    <div
                      css="${css`
                        display: flex;
                      `}"
                    >
                      <input
                        type="password"
                        name="courseAIProviderAPIKey"
                        $${
                          typeof request.state.user
                            .courseAIProviderAPIKeyEncrypted !== "string"
                            ? html`required`
                            : /* prettier-ignore */ html`
                                placeholder="Leave blank to keep the current API key"
                              `
                        }
                        maxlength="2000"
                        class="input--text"
                        css="${css`
                          flex: 1;
                        `}"
                      />
                    </div>
                  </label>
                  <label
                    $${typeof request.state.user.courseAIProviderBaseURL !== "string" ? html`disabled hidden` : html``}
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
                      Base URL
                    </div>
                    <div
                      css="${css`
                        display: flex;
                      `}"
                    >
                      <input
                        type="text"
                        inputmode="url"
                        autocapitalize="off"
                        autocorrect="off"
                        spellcheck="false"
                        name="courseAIProviderBaseURL"
                        placeholder="https://api.example.com/v1"
                        $${
                          typeof request.state.user.courseAIProviderBaseURL ===
                          "string"
                            ? html`value="${request.state.user.courseAIProviderBaseURL}"`
                            : html``
                        }
                        maxlength="2000"
                        required
                        class="input--text"
                        css="${css`
                          flex: 1;
                        `}"
                        javascript="${javascript`
                          this.onvalidate = () => {
                            try {
                              const url = new URL(this.value);
                              if (url.protocol !== "https:" || url.hostname === "localhost" || url.hostname === "127.0.0.1")
                                throw new Error();
                            } catch {
                              throw new radicallyStraightforward.ValidationError("Invalid URL.");
                            }
                          };
                        `}"
                      />
                    </div>
                  </label>
                  <label
                    $${typeof request.state.user.courseAIProviderModel !== "string" ? html`disabled hidden` : html``}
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
                      Model
                    </div>
                    <div
                      css="${css`
                        display: flex;
                      `}"
                    >
                      <input
                        type="text"
                        name="courseAIProviderModel"
                        placeholder="meta-llama/Llama-3-70b-chat-hf"
                        $${
                          typeof request.state.user.courseAIProviderModel ===
                          "string"
                            ? html`value="${request.state.user.courseAIProviderModel}"`
                            : html``
                        }
                        maxlength="2000"
                        required
                        class="input--text"
                        css="${css`
                          flex: 1;
                        `}"
                      />
                    </div>
                  </label>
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
                      Update Course AI provider
                    </button>
                  </div>
                </div>
              </details>
              <details>
                <summary
                  class="button button--rectangle button--transparent"
                  css="${css`
                    font-weight: var(--font-weight--500);
                  `}"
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
                  Danger zone
                </summary>
                <div
                  css="${css`
                    padding: var(--size--0-5rem) var(--size--0rem);
                    border-bottom: var(--border-width--1px) solid
                      light-dark(
                        var(--color--slate--8),
                        var(--color--slate--2)
                      );
                    display: flex;
                    flex-direction: column;
                    gap: var(--size--1rem);
                  `}"
                >
                  <div
                    type="form"
                    method="POST"
                    action="/settings/delete-my-account"
                    css="${css`
                      font-size: var(--font-size--0-75rem);
                      line-height: var(--font-size--0-75rem--line-height);
                    `}"
                  >
                    <button
                      type="submit"
                      class="button button--rectangle button--red"
                    >
                      Delete my account
                    </button>
                  </div>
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
    pathname: "/settings/general-settings",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          name: string;
          avatarImage: serverTypes.RequestBodyFile;
          "avatarImage--remove": "on";
          darkMode:
            "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (request.state.user === undefined) return;
      if (
        typeof request.body.name !== "string" ||
        request.body.name.trim() === "" ||
        (request.body.avatarImage?.file === true &&
          request.body.avatarImage.mimeType !== "image/jpeg" &&
          request.body.avatarImage.mimeType !== "image/png") ||
        (request.body.darkMode !== "userDarkModeSystem" &&
          request.body.darkMode !== "userDarkModeLight" &&
          request.body.darkMode !== "userDarkModeDark")
      )
        throw "validation";
      let avatarImage: string | undefined;
      if (request.body.avatarImage?.file === true) {
        const relativePath = `files/${cryptoRandomString({
          length: 20,
          characters: "abcdefghijklmnopqrstuvwxyz0123456789",
        })}/${path.basename(request.body.avatarImage.path)}`;
        const absolutePath = path.join(
          application.userConfiguration.dataDirectory,
          relativePath,
        );
        await fs.mkdir(path.dirname(absolutePath), { recursive: true });
        await fs.copyFile(request.body.avatarImage.path, absolutePath);
        await sharp(absolutePath, { autoOrient: true })
          .resize({ width: 256 /* var(--size--16rem) */, height: 256 })
          .toFile(`${absolutePath}.webp`);
        avatarImage = `/${relativePath}.webp`;
      }
      application.database.run(
        sql`
          update "users"
          set
            "name" = ${request.body.name},
            ${typeof avatarImage === "string" ? sql`"avatarImage" = ${avatarImage},` : request.body["avatarImage--remove"] === "on" ? sql`"avatarImage" = null,` : sql``}
            "darkMode" = ${request.body.darkMode}
          where "id" = ${request.state.user.id};
        `,
      );
      response.setFlash!(html`
        <div class="flash--green">General settings updated successfully.</div>
      `);
      response.redirect!("/settings");
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: "/settings/email-address",
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        { email: string },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        request.state.user === undefined ||
        typeof request.state.user.passwordPasswordHash !== "string"
      )
        return;
      if (
        typeof request.body.email !== "string" ||
        !request.body.email.match(utilities.emailRegExp) ||
        request.body.email === request.state.user.email
      )
        throw "validation";
      request.state.user.emailVerificationEmail = request.body.email;
      const emailVerificationNonce = cryptoRandomString({
        length: 100,
        type: "numeric",
      });
      request.state.user.emailVerificationNonceTokenHash =
        cryptography.TokenHash.hash(emailVerificationNonce);
      request.state.user.emailVerificationNonceCreatedAt =
        Temporal.Now.instant().toString();
      application.database.run(
        sql`
          update "users"
          set
            "emailVerificationEmail" = ${request.state.user.emailVerificationEmail},
            "emailVerificationNonceTokenHash" = ${request.state.user.emailVerificationNonceTokenHash},
            "emailVerificationNonceCreatedAt" = ${request.state.user.emailVerificationNonceCreatedAt}
          where "id" = ${request.state.user.id};
        `,
      );
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user.email,
          subject: "Trying to change email address",
          html: html`
            <p>
              Someone is trying to change an account on Courselore from the
              email address <code>${request.state.user.email}</code> to the
              email address
              <code>${request.state.user.emailVerificationEmail}</code>.
            </p>
            <p>
              If it was you, please check the inbox for
              <code>${request.state.user.emailVerificationEmail}</code> to
              verify the email address.
            </p>
            <p>
              If it was not you, please report the issue to
              <a
                href="mailto:${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }?${new URLSearchParams({
                  subject: "Potential impersonation",
                  body: `Email: ${request.state.user.email}`,
                })
                  .toString()
                  .replaceAll("+", "%20")}"
                >${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }</a
              >
            </p>
          `,
        },
      });
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user.emailVerificationEmail,
          subject: "Email verification",
          html: html`
            <p>
              Someone is trying to change an account on Courselore from the
              email address <code>${request.state.user.email}</code> to the
              email address
              <code>${request.state.user.emailVerificationEmail}</code>.
            </p>
            <p>
              If it was you, please confirm your email:
              <a
                href="https://${
                  application.userConfiguration.hostname
                }/authentication/email-verification/${emailVerificationNonce}${
                  request.URL.search
                }"
                >https://${
                  application.userConfiguration.hostname
                }/authentication/email-verification/${emailVerificationNonce}${
                  request.URL.search
                }</a
              >
            </p>
            <p>
              If it was not you, please report the issue to
              <a
                href="mailto:${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }?${new URLSearchParams({
                  subject: "Potential impersonation",
                  body: `Email: ${request.state.user.emailVerificationEmail}`,
                })
                  .toString()
                  .replaceAll("+", "%20")}"
                >${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }</a
              >
            </p>
          `,
        },
      });
      response.setFlash!(html`
        <div class="flash--green">
          Check your inbox to verify the new email address.
        </div>
      `);
      response.redirect!("/settings");
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: "/settings/password",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        { currentPassword: string; newPassword: string },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        request.state.userSession === undefined ||
        request.state.user === undefined ||
        typeof request.state.user.passwordPasswordHash !== "string"
      )
        return;
      if (
        typeof request.body.currentPassword !== "string" ||
        request.body.currentPassword.length < 8 ||
        typeof request.body.newPassword !== "string" ||
        request.body.newPassword.length < 8 ||
        request.body.currentPassword === request.body.newPassword
      )
        throw "validation";
      if (
        !(await cryptography.PasswordHash.verify(
          request.state.user.passwordPasswordHash,
          request.body.currentPassword,
        ))
      ) {
        response.setFlash!(html`
          <div class="flash--red">Invalid “Current password”.</div>
        `);
        response.redirect!("/settings");
        return;
      }
      request.state.user.passwordPasswordHash =
        await cryptography.PasswordHash.hash(request.body.newPassword);
      application.database.run(
        sql`
          update "users"
          set "passwordPasswordHash" = ${request.state.user.passwordPasswordHash}
          where "id" = ${request.state.user.id};
        `,
      );
      application.database.run(
        sql`
          delete from "userSessions"
          where
            "id" != ${request.state.userSession.id} and
            "user" = ${request.state.user.id};
        `,
      );
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user.email,
          subject: "Password changed",
          html: html`
            <p>
              Someone changed the password for an account on Courselore with the
              following email address:
              <code>${request.state.user.email}</code>
            </p>
            <p>
              If it was not you, please report the issue to
              <a
                href="mailto:${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }?${new URLSearchParams({
                  subject: "Potential impersonation",
                  body: `Email: ${request.state.user.email}`,
                })
                  .toString()
                  .replaceAll("+", "%20")}"
                >${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }</a
              >
            </p>
          `,
        },
      });
      response.setFlash!(html`
        <div class="flash--green">Password updated successfully.</div>
      `);
      response.redirect!("/settings");
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/settings/two-factor-authentication",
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
        request.state.user === undefined ||
        typeof request.state.user.passwordPasswordHash !== "string" ||
        Boolean(request.state.user.twoFactorAuthenticationEnabled) === true
      )
        return;
      const twoFactorAuthenticationSecret = new OTPAuth.Secret().base32;
      request.state.user.twoFactorAuthenticationSecretEncrypted =
        cryptography.SymmetricEncryption.encrypt(
          application.applicationConfiguration.secretKey,
          twoFactorAuthenticationSecret,
        );
      const twoFactorAuthenticationRecoveryCodes = Array.from(
        { length: 10 },
        () => cryptoRandomString({ length: 10, type: "numeric" }),
      );
      request.state.user.twoFactorAuthenticationRecoveryCodesPasswordHashes =
        JSON.stringify(
          await Promise.all(
            twoFactorAuthenticationRecoveryCodes.map(
              (twoFactorAuthenticationRecoveryCode: string) =>
                cryptography.PasswordHash.hash(
                  twoFactorAuthenticationRecoveryCode,
                ),
            ),
          ),
        );
      application.database.run(
        sql`
          update "users"
          set
            "twoFactorAuthenticationSecretEncrypted" = ${request.state.user.twoFactorAuthenticationSecretEncrypted},
            "twoFactorAuthenticationRecoveryCodesPasswordHashes" = ${request.state.user.twoFactorAuthenticationRecoveryCodesPasswordHashes}
          where "id" = ${request.state.user.id};
        `,
      );
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Two-factor authentication · Courselore</title>`,
          body: html`
            <div
              type="form"
              method="POST"
              action="/settings/two-factor-authentication/enable${
                request.URL.search
              }"
              css="${css`
                display: flex;
                flex-direction: column;
                gap: var(--size--1rem);
              `}"
            >
              <div
                css="${css`
                  font-size: var(--font-size--1rem);
                  line-height: var(--font-size--1rem--line-height);
                  font-weight: var(--font-weight--800);
                `}"
              >
                Two-factor authentication
              </div>
              <div
                css="${css`
                  display: flex;
                  flex-direction: column;
                  gap: var(--size--0-5rem);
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
                  QR code
                </div>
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
                  Scan the following QR code with a two-factor authentication
                  application on your phone, for example, Google Authenticator.
                </div>
                $${await (async () => {
                  const otpAuthURL = new OTPAuth.TOTP({
                    issuer: `Courselore (${application.userConfiguration.hostname})`,
                    label: request.state.user!.email,
                    secret: twoFactorAuthenticationSecret,
                  }).toString();
                  return html`
                    <div
                      css="${css`
                        display: flex;
                        justify-content: center;
                      `}"
                    >
                      <div
                        css="${css`
                          max-width: var(--size--12rem);
                          width: 100%;
                        `}"
                      >
                        $${(
                          await QRCode.toString(otpAuthURL, {
                            type: "svg",
                            margin: 0,
                          })
                        )
                          .replace("#000000", "currentColor")
                          .replace("#ffffff", "transparent")}
                      </div>
                    </div>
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
                      <a href="${otpAuthURL}" class="link">
                        Are you using Courselore from the phone in which you
                        have the two-factor authentication application?
                      </a>
                    </div>
                  `;
                })()}
              </div>
              <hr class="separator" />
              <div
                css="${css`
                  display: flex;
                  flex-direction: column;
                  gap: var(--size--0-5rem);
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
                  Recovery codes
                </div>
                <ul
                  css="${css`
                    font-family:
                      "Roboto Mono Variable", var(--font-family--monospace);
                    columns: 2;
                  `}"
                >
                  $${twoFactorAuthenticationRecoveryCodes.map(
                    (twoFactorAuthenticationRecoveryCode: string) =>
                      html`<li>${twoFactorAuthenticationRecoveryCode}</li>`,
                  )}
                </ul>
                <label class="button button--rectangle button--transparent">
                  <input type="checkbox" class="input--checkbox" required />  I
                  have saved the recovery codes to use in case I lose the device
                  that generates two-factor authentication codes
                </label>
              </div>
              <hr class="separator" />
              <label>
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
                  Password confirmation
                </div>
                <div
                  css="${css`
                    display: flex;
                  `}"
                >
                  <input
                    type="password"
                    name="passwordConfirmation"
                    required
                    minlength="8"
                    maxlength="2000"
                    class="input--text"
                    css="${css`
                      flex: 1;
                    `}"
                  />
                </div>
              </label>
              <label>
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
                  Two-factor authentication code
                </div>
                <div
                  css="${css`
                    display: flex;
                  `}"
                >
                  <input
                    type="text"
                    inputmode="numeric"
                    name="twoFactorAuthenticationCode"
                    required
                    minlength="6"
                    class="input--text"
                    css="${css`
                      flex: 1;
                    `}"
                  />
                </div>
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
                  This is a code generated by your two-factor authentication
                  application for Courselore.
                </div>
              </label>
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
                  Enable two-factor authentication
                </button>
              </div>
            </div>
          `,
        }),
      );
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/settings/two-factor-authentication/enable",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          passwordConfirmation: string;
          twoFactorAuthenticationCode: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        request.state.userSession === undefined ||
        request.state.user === undefined ||
        typeof request.state.user.passwordPasswordHash !== "string" ||
        Boolean(request.state.user.twoFactorAuthenticationEnabled) === true ||
        typeof request.state.user.twoFactorAuthenticationSecretEncrypted !==
          "string" ||
        typeof request.state.user
          .twoFactorAuthenticationRecoveryCodesPasswordHashes !== "string"
      )
        return;
      if (
        typeof request.body.passwordConfirmation !== "string" ||
        request.body.passwordConfirmation.length < 8 ||
        typeof request.body.twoFactorAuthenticationCode !== "string" ||
        request.body.twoFactorAuthenticationCode.length < 6
      )
        throw "validation";
      const passwordConfirmationVerification =
        await cryptography.PasswordHash.verify(
          request.state.user.passwordPasswordHash,
          request.body.passwordConfirmation,
        );
      const twoFactorAuthenticationCodeVerification =
        new OTPAuth.TOTP({
          secret: cryptography.SymmetricEncryption.decrypt(
            application.applicationConfiguration.secretKey,
            request.state.user.twoFactorAuthenticationSecretEncrypted,
          ),
        }).validate({
          token: request.body.twoFactorAuthenticationCode,
        }) !== null;
      if (
        !passwordConfirmationVerification ||
        !twoFactorAuthenticationCodeVerification
      ) {
        response.setFlash!(html`
          <div class="flash--red">
            Invalid “Password confirmation” or “Two-factor authentication code”.
          </div>
        `);
        response.redirect!(`/settings`);
        return;
      }
      request.state.user.twoFactorAuthenticationEnabled = Number(true);
      application.database.run(
        sql`
          update "users"
          set "twoFactorAuthenticationEnabled" = ${request.state.user.twoFactorAuthenticationEnabled}
          where "id" = ${request.state.user.id};
        `,
      );
      application.database.run(
        sql`
          delete from "userSessions"
          where
            "id" != ${request.state.userSession.id} and
            "user" = ${request.state.user.id};
        `,
      );
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user.email,
          subject: "Two-factor authentication enabled",
          html: html`
            <p>
              Someone enabled two-factor authentication in Courselore for the
              following email address:
              <code>${request.state.user.email}</code>
            </p>
            <p>
              If it was not you, please report the issue to
              <a
                href="mailto:${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }?${new URLSearchParams({
                  subject: "Potential impersonation",
                  body: `Email: ${request.state.user.email}`,
                })
                  .toString()
                  .replaceAll("+", "%20")}"
                >${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }</a
              >
            </p>
          `,
        },
      });
      response.setFlash!(html`
        <div class="flash--green">
          Two-factor authentication enabled successfully.
        </div>
      `);
      response.redirect!("/settings");
    },
  });

  application.webServer?.push({
    method: "DELETE",
    pathname: "/settings/two-factor-authentication",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          passwordConfirmation: string;
          twoFactorAuthenticationCode: string;
          twoFactorAuthenticationRecoveryCode: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        request.state.userSession === undefined ||
        request.state.user === undefined ||
        typeof request.state.user.passwordPasswordHash !== "string" ||
        Boolean(request.state.user.twoFactorAuthenticationEnabled) === false ||
        typeof request.state.user.twoFactorAuthenticationSecretEncrypted !==
          "string" ||
        typeof request.state.user
          .twoFactorAuthenticationRecoveryCodesPasswordHashes !== "string"
      )
        return;
      if (
        typeof request.body.passwordConfirmation !== "string" ||
        request.body.passwordConfirmation.length < 8 ||
        (typeof request.body.twoFactorAuthenticationCode !== "string" &&
          typeof request.body.twoFactorAuthenticationRecoveryCode !==
            "string") ||
        (typeof request.body.twoFactorAuthenticationCode === "string" &&
          typeof request.body.twoFactorAuthenticationRecoveryCode ===
            "string") ||
        (typeof request.body.twoFactorAuthenticationCode === "string" &&
          request.body.twoFactorAuthenticationCode.length < 6) ||
        (typeof request.body.twoFactorAuthenticationRecoveryCode === "string" &&
          request.body.twoFactorAuthenticationRecoveryCode.length < 10)
      )
        throw "validation";
      const passwordConfirmationVerification =
        await cryptography.PasswordHash.verify(
          request.state.user.passwordPasswordHash,
          request.body.passwordConfirmation,
        );
      const twoFactorAuthenticationCodeVerification =
        (typeof request.body.twoFactorAuthenticationCode === "string" &&
          new OTPAuth.TOTP({
            secret: cryptography.SymmetricEncryption.decrypt(
              application.applicationConfiguration.secretKey,
              request.state.user.twoFactorAuthenticationSecretEncrypted,
            ),
          }).validate({
            token: request.body.twoFactorAuthenticationCode,
          }) !== null) ||
        (typeof request.body.twoFactorAuthenticationRecoveryCode === "string" &&
          (
            await Promise.all(
              JSON.parse(
                request.state.user
                  .twoFactorAuthenticationRecoveryCodesPasswordHashes,
              ).map((twoFactorAuthenticationRecoveryCode: string) =>
                cryptography.PasswordHash.verify(
                  twoFactorAuthenticationRecoveryCode,
                  request.body.twoFactorAuthenticationRecoveryCode!,
                ),
              ),
            )
          ).includes(true));
      if (
        !passwordConfirmationVerification ||
        !twoFactorAuthenticationCodeVerification
      ) {
        response.setFlash!(html`
          <div class="flash--red">
            Invalid “Password confirmation” or
            ${
              typeof request.body.twoFactorAuthenticationCode === "string"
                ? "“Two-factor authentication code”"
                : typeof request.body.twoFactorAuthenticationRecoveryCode ===
                    "string"
                  ? "“Two-factor authentication recovery code”"
                  : (() => {
                      throw new Error();
                    })()
            }.
          </div>
        `);
        response.redirect!("/settings");
        return;
      }
      request.state.user.twoFactorAuthenticationEnabled = Number(false);
      request.state.user.twoFactorAuthenticationSecretEncrypted = null;
      request.state.user.twoFactorAuthenticationRecoveryCodesPasswordHashes =
        null;
      application.database.run(
        sql`
          update "users"
          set
            "twoFactorAuthenticationEnabled" = ${request.state.user.twoFactorAuthenticationEnabled},
            "twoFactorAuthenticationSecretEncrypted" = ${request.state.user.twoFactorAuthenticationSecretEncrypted},
            "twoFactorAuthenticationRecoveryCodesPasswordHashes" = ${request.state.user.twoFactorAuthenticationRecoveryCodesPasswordHashes}
          where "id" = ${request.state.user.id};
        `,
      );
      application.database.run(
        sql`
          delete from "userSessions"
          where
            "id" != ${request.state.userSession.id} and
            "user" = ${request.state.user.id};
        `,
      );
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user.email,
          subject: "Two-factor authentication disabled",
          html: html`
            <p>
              Someone disabled two-factor authentication in Courselore for the
              following email address:
              <code>${request.state.user.email}</code>
            </p>
            <p>
              If it was not you, please report the issue to
              <a
                href="mailto:${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }?${new URLSearchParams({
                  subject: "Potential impersonation",
                  body: `Email: ${request.state.user.email}`,
                })
                  .toString()
                  .replaceAll("+", "%20")}"
                >${
                  application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"
                }</a
              >
            </p>
          `,
        },
      });
      response.setFlash!(html`
        <div class="flash--green">
          Two-factor authentication disabled successfully.
        </div>
      `);
      response.redirect!("/settings");
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: "/settings/email-notifications",
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          emailNotificationsForCourseForumForAllMessages: "on";
          emailNotificationsForCourseForumForMessagesIncludingAMention: "on";
          emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: "on";
          emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: "on";
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (request.state.user === undefined) return;
      application.database.run(
        sql`
          update "users"
          set
            "emailNotificationsForCourseForumForAllMessages" = ${Number(request.body.emailNotificationsForCourseForumForAllMessages === "on")},
            "emailNotificationsForCourseForumForMessagesIncludingAMention" = ${Number(request.body.emailNotificationsForCourseForumForMessagesIncludingAMention === "on")},
            "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated" = ${Number(request.body.emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated === "on")},
            "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted" = ${Number(request.body.emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted === "on")}
          where "id" = ${request.state.user.id};
        `,
      );
      response.setFlash!(html`
        <div class="flash--green">
          Email notifications updated successfully.
        </div>
      `);
      response.redirect!("/settings");
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: "/settings/course-ai-provider",
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseAIProviderEnabled: "on";
          courseAIProviderType: string;
          courseAIProviderAPIKey: string;
          courseAIProviderBaseURL: string;
          courseAIProviderModel: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (request.state.user === undefined) return;
      if (request.body.courseAIProviderEnabled === "on") {
        if (
          (request.body.courseAIProviderType !== "openAI" &&
            request.body.courseAIProviderType !== "anthropic" &&
            request.body.courseAIProviderType !== "google" &&
            request.body.courseAIProviderType !== "openAICompatible") ||
          (typeof request.state.user.courseAIProviderAPIKeyEncrypted !==
            "string" &&
            (typeof request.body.courseAIProviderAPIKey !== "string" ||
              request.body.courseAIProviderAPIKey.trim().length === 0)) ||
          (request.body.courseAIProviderType === "openAICompatible" &&
            (typeof request.body.courseAIProviderBaseURL !== "string" ||
              request.body.courseAIProviderBaseURL.trim() === "" ||
              (() => {
                try {
                  const url = new URL(request.body.courseAIProviderBaseURL);
                  if (
                    url.protocol !== "https:" ||
                    url.hostname === "localhost" ||
                    url.hostname === "127.0.0.1"
                  )
                    throw new Error();
                  return false;
                } catch {
                  return true;
                }
              })() ||
              typeof request.body.courseAIProviderModel !== "string" ||
              request.body.courseAIProviderModel.trim() === ""))
        )
          throw "validation";
        application.database.run(
          sql`
            update "users"
            set
              "courseAIProviderType" = ${request.body.courseAIProviderType},
              ${
                typeof request.body.courseAIProviderAPIKey === "string" &&
                0 < request.body.courseAIProviderAPIKey.trim().length
                  ? sql`
                      "courseAIProviderAPIKeyEncrypted" = ${cryptography.SymmetricEncryption.encrypt(application.applicationConfiguration.secretKey, request.body.courseAIProviderAPIKey)},
                    `
                  : sql``
              }
              "courseAIProviderBaseURL" = ${request.body.courseAIProviderType === "openAICompatible" ? request.body.courseAIProviderBaseURL! : null},
              "courseAIProviderModel" = ${request.body.courseAIProviderType === "openAICompatible" ? request.body.courseAIProviderModel! : null}
            where "id" = ${request.state.user.id};
          `,
        );
      } else
        application.database.run(
          sql`
            update "users"
            set
              "courseAIProviderType" = null,
              "courseAIProviderAPIKeyEncrypted" = null,
              "courseAIProviderBaseURL" = null,
              "courseAIProviderModel" = null
            where "id" = ${request.state.user.id};
          `,
        );
      response.setFlash!(html`
        <div class="flash--green">Course AI provider updated successfully.</div>
      `);
      response.redirect!("/settings");
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/settings/delete-my-account",
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (request.state.user === undefined) return;
      const deleteMyAccountNonce = cryptoRandomString({
        length: 100,
        type: "numeric",
      });
      const deleteMyAccountNonceTokenHash =
        cryptography.TokenHash.hash(deleteMyAccountNonce);
      if (
        request.state.user.deleteMyAccountNonceCreatedAt === null ||
        request.state.user.deleteMyAccountNonceCreatedAt <
          Temporal.Now.instant().subtract({ minutes: 5 }).toString()
      ) {
        request.state.user.deleteMyAccountNonceTokenHash =
          deleteMyAccountNonceTokenHash;
        request.state.user.deleteMyAccountNonceCreatedAt =
          Temporal.Now.instant().toString();
        application.database.run(
          sql`
            update "users"
            set
              "deleteMyAccountNonceTokenHash" = ${request.state.user.deleteMyAccountNonceTokenHash},
              "deleteMyAccountNonceCreatedAt" = ${request.state.user.deleteMyAccountNonceCreatedAt}
            where "id" = ${request.state.user.id};
          `,
        );
        application.database.backgroundJob({
          type: "email",
          parameters: {
            from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
            to: request.state.user.email,
            subject: "Delete my account",
            html: html`
              <p>
                Someone is trying to delete an account on Courselore with the
                following email address:
                <code>${request.state.user.email}</code>
              </p>
              <p>
                If it was you, please delete your account:
                <a
                  href="https://${
                    application.userConfiguration.hostname
                  }/settings/delete-my-account/${deleteMyAccountNonce}"
                  >https://${
                    application.userConfiguration.hostname
                  }/settings/delete-my-account/${deleteMyAccountNonce}</a
                >
              </p>
              <p>
                If it was not you, please report the issue to
                <a
                  href="mailto:${
                    application.userConfiguration.systemAdministratorEmail ??
                    "system-administrator@courselore.org"
                  }?${new URLSearchParams({
                    subject: "Potential impersonation",
                    body: `Email: ${request.state.user.emailVerificationEmail}`,
                  })
                    .toString()
                    .replaceAll("+", "%20")}"
                  >${
                    application.userConfiguration.systemAdministratorEmail ??
                    "system-administrator@courselore.org"
                  }</a
                >
              </p>
            `,
          },
        });
      }
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Delete my account · Courselore</title>`,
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
                Delete my account
              </div>
              <p>To continue please check your email.</p>
            </div>
          `,
        }),
      );
    },
  });

  if (application.commandLineArguments.values.type === "backgroundJobWorker")
    node.setInterval(
      {
        duration: Temporal.Duration.from({ minutes: 1 }).total("milliseconds"),
      },
      () => {
        application.database.run(
          sql`
            update "users"
            set
              "deleteMyAccountNonceTokenHash" = null,
              "deleteMyAccountNonceCreatedAt" = null
            where "deleteMyAccountNonceCreatedAt" < ${Temporal.Now.instant().subtract({ minutes: 15 }).toString()};
          `,
        );
      },
    );

  application.webServer?.push({
    method: "GET",
    pathname: new RegExp(
      "^/settings/delete-my-account/(?<deleteMyAccountNonce>[0-9]+)$",
    ),
    handler: (
      request: serverTypes.Request<
        { deleteMyAccountNonce: string },
        {},
        {},
        {},
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        typeof request.pathname.deleteMyAccountNonce !== "string" ||
        request.state.user === undefined
      )
        return;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Delete my account · Courselore</title>`,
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
                Delete my account
              </div>
              <div
                type="form"
                method="DELETE"
                action="/settings/delete-my-account/${request.pathname.deleteMyAccountNonce}"
                css="${css`
                  display: flex;
                  flex-direction: column;
                  gap: var(--size--1rem);
                `}"
              >
                <label>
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
                    Name confirmation
                  </div>
                  <div
                    css="${css`
                      display: flex;
                    `}"
                  >
                    <input
                      type="text"
                      placeholder="${request.state.user.name}"
                      required
                      maxlength="2000"
                      class="input--text"
                      css="${css`
                        flex: 1;
                      `}"
                      javascript="${javascript`
                        this.onvalidate = () => {
                          if (this.value !== ${request.state.user.name})
                            throw new radicallyStraightforward.ValidationError(${`Incorrect name confirmation: “${request.state.user.name}”`});
                        };
                      `}"
                    />
                  </div>
                </label>
                <label>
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
                    Email confirmation
                  </div>
                  <div
                    css="${css`
                      display: flex;
                    `}"
                  >
                    <input
                      type="text"
                      placeholder="${request.state.user.email}"
                      required
                      maxlength="2000"
                      class="input--text"
                      css="${css`
                        flex: 1;
                      `}"
                      javascript="${javascript`
                        this.onvalidate = () => {
                          if (this.value !== ${request.state.user.email})
                            throw new radicallyStraightforward.ValidationError(${`Incorrect email confirmation: “${request.state.user.email}”`});
                        };
                      `}"
                    />
                  </div>
                </label>
                $${
                  typeof request.state.user.passwordPasswordHash === "string"
                    ? html`
                        <label>
                          <div
                            css="${css`
                              font-size: var(--font-size--0-75rem);
                              line-height: var(
                                --font-size--0-75rem--line-height
                              );
                              font-weight: var(--font-weight--600);
                              color: light-dark(
                                var(--color--slate--5),
                                var(--color--slate--5)
                              );
                            `}"
                          >
                            Password confirmation
                          </div>
                          <div
                            css="${css`
                              display: flex;
                            `}"
                          >
                            <input
                              type="password"
                              name="passwordConfirmation"
                              required
                              minlength="8"
                              maxlength="2000"
                              class="input--text"
                              css="${css`
                                flex: 1;
                              `}"
                            />
                          </div>
                        </label>
                      `
                    : html``
                }
                $${
                  Boolean(request.state.user.twoFactorAuthenticationEnabled)
                    ? html`
                        <div
                          key="twoFactorAuthenticationCode"
                          css="${css`
                            display: flex;
                            flex-direction: column;
                            gap: var(--size--0-25rem);
                          `}"
                        >
                          <label>
                            <div
                              css="${css`
                                font-size: var(--font-size--0-75rem);
                                line-height: var(
                                  --font-size--0-75rem--line-height
                                );
                                font-weight: var(--font-weight--600);
                                color: light-dark(
                                  var(--color--slate--5),
                                  var(--color--slate--5)
                                );
                              `}"
                            >
                              Two-factor authentication code
                            </div>
                            <div
                              css="${css`
                                display: flex;
                              `}"
                            >
                              <input
                                type="text"
                                inputmode="numeric"
                                name="twoFactorAuthenticationCode"
                                required
                                minlength="6"
                                class="input--text"
                                css="${css`
                                  flex: 1;
                                `}"
                              />
                            </div>
                          </label>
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
                            `}"
                          >
                            <button
                              type="button"
                              class="button button--rectangle button--transparent"
                              javascript="${javascript`
                                this.onclick = () => {
                                  this.closest('[type~="form"]').querySelector('[key~="twoFactorAuthenticationCode"]').hidden = true;
                                  this.closest('[type~="form"]').querySelector('[name="twoFactorAuthenticationCode"]').disabled = true;
                                  this.closest('[type~="form"]').querySelector('[key~="twoFactorAuthenticationRecoveryCode"]').hidden = false;
                                  this.closest('[type~="form"]').querySelector('[name="twoFactorAuthenticationRecoveryCode"]').disabled = false;
                                };
                              `}"
                            >
                              Use two-factor authentication recovery code
                              instead
                            </button>
                          </div>
                        </div>
                        <div
                          key="twoFactorAuthenticationRecoveryCode"
                          hidden
                          css="${css`
                            display: flex;
                            flex-direction: column;
                            gap: var(--size--0-25rem);
                          `}"
                        >
                          <label>
                            <div
                              css="${css`
                                font-size: var(--font-size--0-75rem);
                                line-height: var(
                                  --font-size--0-75rem--line-height
                                );
                                font-weight: var(--font-weight--600);
                                color: light-dark(
                                  var(--color--slate--5),
                                  var(--color--slate--5)
                                );
                              `}"
                            >
                              Two-factor authentication recovery code
                            </div>
                            <div
                              css="${css`
                                display: flex;
                              `}"
                            >
                              <input
                                type="text"
                                inputmode="numeric"
                                name="twoFactorAuthenticationRecoveryCode"
                                required
                                minlength="10"
                                disabled
                                class="input--text"
                                css="${css`
                                  flex: 1;
                                `}"
                              />
                            </div>
                          </label>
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
                            The recovery codes have been shown to you when you
                            enabled two-factor authentication. Ten recovery
                            codes have been shown, and you may use any one of
                            them above.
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
                            `}"
                          >
                            <button
                              type="button"
                              class="button button--rectangle button--transparent"
                              javascript="${javascript`
                                this.onclick = () => {
                                  this.closest('[type~="form"]').querySelector('[key~="twoFactorAuthenticationCode"]').hidden = false;
                                  this.closest('[type~="form"]').querySelector('[name="twoFactorAuthenticationCode"]').disabled = false;
                                  this.closest('[type~="form"]').querySelector('[key~="twoFactorAuthenticationRecoveryCode"]').hidden = true;
                                  this.closest('[type~="form"]').querySelector('[name="twoFactorAuthenticationRecoveryCode"]').disabled = true;
                                };
                              `}"
                            >
                              Use two-factor authentication code instead
                            </button>
                          </div>
                        </div>
                      `
                    : html``
                }
                <label class="button button--rectangle button--transparent">
                  <input type="checkbox" class="input--checkbox" required />  I
                  understand that this action cannot be undone and that I’ll
                  lose access to all my courses
                </label>
                <div
                  css="${css`
                    font-size: var(--font-size--0-75rem);
                    line-height: var(--font-size--0-75rem--line-height);
                  `}"
                >
                  <button
                    type="submit"
                    class="button button--rectangle button--red"
                  >
                    Delete my account
                  </button>
                </div>
              </div>
            </div>
          `,
        }),
      );
    },
  });

  application.webServer?.push({
    method: "DELETE",
    pathname: new RegExp(
      "^/settings/delete-my-account/(?<deleteMyAccountNonce>[0-9]+)$",
    ),
    handler: async (
      request: serverTypes.Request<
        { deleteMyAccountNonce: string },
        {},
        {},
        {
          passwordConfirmation: string;
          twoFactorAuthenticationCode: string;
          twoFactorAuthenticationRecoveryCode: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        typeof request.pathname.deleteMyAccountNonce !== "string" ||
        request.state.user === undefined
      )
        return;
      if (
        (typeof request.state.user.passwordPasswordHash === "string" &&
          (typeof request.body.passwordConfirmation !== "string" ||
            request.body.passwordConfirmation.length < 8)) ||
        (Boolean(request.state.user.twoFactorAuthenticationEnabled) === true &&
          ((typeof request.body.twoFactorAuthenticationCode !== "string" &&
            typeof request.body.twoFactorAuthenticationRecoveryCode !==
              "string") ||
            (typeof request.body.twoFactorAuthenticationCode === "string" &&
              typeof request.body.twoFactorAuthenticationRecoveryCode ===
                "string") ||
            (typeof request.body.twoFactorAuthenticationCode === "string" &&
              request.body.twoFactorAuthenticationCode.length < 6) ||
            (typeof request.body.twoFactorAuthenticationRecoveryCode ===
              "string" &&
              request.body.twoFactorAuthenticationRecoveryCode.length < 10)))
      )
        throw "validation";
      const deleteMyAccountNonceVerification =
        cryptography.TokenHash.verify(
          request.state.user.deleteMyAccountNonceTokenHash ??
            "5235aadf13a5b2b37a277d0022fc8d296721219a1bffa22d2f88383cb577c776",
          request.pathname.deleteMyAccountNonce,
        ) &&
        typeof request.state.user.deleteMyAccountNonceTokenHash === "string";
      const passwordConfirmationVerification =
        typeof request.state.user.passwordPasswordHash === "string"
          ? await cryptography.PasswordHash.verify(
              request.state.user.passwordPasswordHash,
              request.body.passwordConfirmation!,
            )
          : true;
      const twoFactorAuthenticationCodeVerification =
        Boolean(request.state.user.twoFactorAuthenticationEnabled) === true
          ? (typeof request.body.twoFactorAuthenticationCode === "string" &&
              new OTPAuth.TOTP({
                secret: cryptography.SymmetricEncryption.decrypt(
                  application.applicationConfiguration.secretKey,
                  request.state.user.twoFactorAuthenticationSecretEncrypted!,
                ),
              }).validate({
                token: request.body.twoFactorAuthenticationCode,
              }) !== null) ||
            (typeof request.body.twoFactorAuthenticationRecoveryCode ===
              "string" &&
              (
                await Promise.all(
                  JSON.parse(
                    request.state.user
                      .twoFactorAuthenticationRecoveryCodesPasswordHashes!,
                  ).map((twoFactorAuthenticationRecoveryCode: string) =>
                    cryptography.PasswordHash.verify(
                      twoFactorAuthenticationRecoveryCode,
                      request.body.twoFactorAuthenticationRecoveryCode!,
                    ),
                  ),
                )
              ).includes(true))
          : true;
      if (
        !deleteMyAccountNonceVerification ||
        !passwordConfirmationVerification ||
        !twoFactorAuthenticationCodeVerification
      ) {
        response.setFlash!(html`
          <div class="flash--red">
            There’s something wrong with this request to delete your account.
            Please start a new request to delete your account.
          </div>
        `);
        response.redirect!("/settings");
        return;
      }
      application.database.transaction(() => {
        application.database.run(
          sql`
            update "users"
            set "mostRecentlyVisitedCourseParticipation" = null
            where "id" = ${request.state.user!.id};
          `,
        );
        for (const courseParticipation of application.database.all<{
          id: number;
        }>(
          sql`
            select "id"
            from "courseParticipations"
            where "user" = ${request.state.user!.id}
            order by "id" asc;
          `,
        )) {
          application.database.run(
            sql`
              delete from "courseForumConversationParticipations" where "courseParticipation" = ${courseParticipation.id};
            `,
          );
          application.database.run(
            sql`
              delete from "courseForumConversationMessageDrafts" where "createdByCourseParticipation" = ${courseParticipation.id};
            `,
          );
          application.database.run(
            sql`
              update "courseForumConversationMessages"
              set "createdByCourseParticipation" = null
              where "createdByCourseParticipation" = ${courseParticipation.id};
            `,
          );
          application.database.run(
            sql`
              update "courseForumConversationMessageViews"
              set "courseParticipation" = null
              where "courseParticipation" = ${courseParticipation.id};
            `,
          );
          application.database.run(
            sql`
              update "courseForumConversationMessageLikes"
              set "courseParticipation" = null
              where "courseParticipation" = ${courseParticipation.id};
            `,
          );
          application.database.run(
            sql`
              delete from "courseForumConversationMessageEmailNotificationReplyTokens"
              where "courseParticipation" = ${courseParticipation.id};
            `,
          );
          for (const courseAIChat of application.database.all<{ id: number }>(
            sql`
              select "id" from "courseAIChats" where "courseParticipation" = ${courseParticipation.id};
            `,
          )) {
            application.database.run(
              sql`
                delete from "courseAIChatMessages" where "courseAIChat" = ${courseAIChat.id};
              `,
            );
            application.database.run(
              sql`
                delete from "courseAIChats" where "id" = ${courseAIChat.id};
              `,
            );
          }
          application.database.run(
            sql`
              delete from "courseParticipations" where "id" = ${courseParticipation.id};
            `,
          );
        }
        application.database.run(
          sql`
            delete from "userSessions" where "user" = ${request.state.user!.id};
          `,
        );
        application.database.run(
          sql`
            delete from "users" where "id" = ${request.state.user!.id};
          `,
        );
        application.database.backgroundJob({
          type: "email",
          parameters: {
            from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
            to: request.state.user!.email,
            subject: "Account deleted",
            html: html`
              <p>
                Someone deleted the account on Courselore with the following
                email address:
                <code>${request.state.user!.email}</code>
              </p>
              <p>
                If it was not you, please report the issue to
                <a
                  href="mailto:${
                    application.userConfiguration.systemAdministratorEmail ??
                    "system-administrator@courselore.org"
                  }?${new URLSearchParams({
                    subject: "Potential impersonation",
                    body: `Email: ${request.state.user!.email}`,
                  })
                    .toString()
                    .replaceAll("+", "%20")}"
                  >${
                    application.userConfiguration.systemAdministratorEmail ??
                    "system-administrator@courselore.org"
                  }</a
                >
              </p>
            `,
          },
        });
      });
      response.setFlash!(html`
        <div class="flash--green">Account deleted.</div>
      `);
      response.redirect!("/", "live-navigation");
    },
  });

  application.partials.userAvatar = ({
    user,
    onlineIndicator = true,
    size = 6,
  }) => {
    const color =
      typeof user === "object"
        ? user.avatarColor
        : user === "courseParticipationDeleted"
          ? "red"
          : user === "anonymous"
            ? "blue"
            : user === "courseAI"
              ? "yellow"
              : (() => {
                  throw new Error();
                })();
    return html`
      <div
        key="user--avatar/${typeof user === "object" ? user.publicId : user}"
        css="${css`
          user-select: none;
          display: grid;
          & > * {
            grid-area: 1 / 1;
          }
        `}"
      >
        $${
          typeof user === "object" && typeof user.avatarImage === "string"
            ? html`
                <img
                  src="${user.avatarImage}"
                  loading="lazy"
                  css="${css`
                    background-color: light-dark(
                      var(--color--white),
                      var(--color--white)
                    );
                    border-radius: var(--border-radius--0-25rem);
                    display: block;
                    object-fit: cover;
                  `} ${
                    size === 6
                      ? css`
                          width: var(--size--1-5rem);
                          height: var(--size--1-5rem);
                        `
                      : size === 9
                        ? css`
                            width: var(--size--2-25rem);
                            height: var(--size--2-25rem);
                          `
                        : (() => {
                            throw new Error();
                          })()
                  }"
                />
              `
            : html`
                <div
                  style="
                    --color: light-dark(var(--color--${color}--2), var(--color--${color}--8));
                    --background-color: light-dark(var(--color--${color}--8), var(--color--${color}--2));
                    --border-color: light-dark(var(--color--${color}--7), var(--color--${color}--1));
                  "
                  css="${css`
                    font-family:
                      "Roboto Serif Variable", var(--font-family--serif);
                    line-height: var(--size--0rem);
                    font-weight: var(--font-weight--900);
                    color: var(--color);
                    background-color: var(--background-color);
                    border: var(--border-width--1px) solid var(--border-color);
                    border-radius: var(--border-radius--0-25rem);
                    overflow: hidden;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                  `} ${
                    size === 6
                      ? `${
                          typeof user === "object"
                            ? css`
                                font-size: var(--font-size--0-625rem);
                              `
                            : css`
                                font-size: var(--font-size--1rem);
                              `
                        } ${css`
                          width: var(--size--1-5rem);
                          height: var(--size--1-5rem);
                        `}`
                      : size === 9
                        ? `${
                            typeof user === "object"
                              ? css`
                                  font-size: var(--font-size--0-875rem);
                                `
                              : css`
                                  font-size: var(--font-size--1-5rem);
                                `
                          } ${css`
                            width: var(--size--2-25rem);
                            height: var(--size--2-25rem);
                          `}`
                        : (() => {
                            throw new Error();
                          })()
                  }"
                >
                  $${
                    typeof user === "object"
                      ? (() => {
                          const nameParts = [
                            ...user.name.matchAll(
                              /[\p{Letter}\p{Number}\p{Private_Use}]+/gu,
                            ),
                          ];
                          return html`${
                            nameParts.length === 0
                              ? (() => {
                                  throw new Error();
                                })()
                              : nameParts.length === 1
                                ? [
                                    ...new Intl.Segmenter("en-US").segment(
                                      nameParts[0][0],
                                    ),
                                  ][0].segment
                                : [
                                    ...new Intl.Segmenter("en-US").segment(
                                      nameParts.at(0)![0],
                                    ),
                                  ][0].segment +
                                  [
                                    ...new Intl.Segmenter("en-US").segment(
                                      nameParts.at(-1)![0],
                                    ),
                                  ][0].segment
                          }`;
                        })()
                      : user === "courseParticipationDeleted"
                        ? html`<i class="bi bi-person-x"></i>`
                        : user === "anonymous"
                          ? html`<i class="bi bi-person"></i>`
                          : user === "courseAI"
                            ? html`<i class="bi bi-stars"></i>`
                            : (() => {
                                throw new Error();
                              })()
                  }
                </div>
              `
        }
        $${
          onlineIndicator && typeof user === "object"
            ? html`
                <div
                  css="${css`
                    font-size: var(--size--0-375rem);
                    line-height: var(--size--0rem);
                    color: light-dark(
                      var(--color--green--5),
                      var(--color--green--5)
                    );
                    justify-self: end;
                    align-self: end;
                    translate: 40% 40%;
                    transition-property: var(--transition-property--opacity);
                    transition-duration: var(--transition-duration--150ms);
                    transition-timing-function: var(
                      --transition-timing-function--ease-in-out
                    );
                  `} ${
                    application.database.get(
                      sql`
                      select true
                      from "userSessions"
                      where
                        "user" = ${user.id} and
                        ${Temporal.Now.instant().subtract({ minutes: 6 }).toString()} < "lastUsedAt";
                    `,
                    ) === undefined
                      ? css`
                          opacity: var(--opacity--0);
                        `
                      : css``
                  }"
                >
                  <i class="bi bi-circle-fill"></i>
                </div>
              `
            : html``
        }
      </div>
    `;
  };

  application.webServer?.push({
    method: "PATCH",
    pathname: "/settings/time-zone",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          timeZone: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (request.state.userSession === undefined) return;
      if (
        typeof request.body.timeZone !== "string" ||
        !Intl.supportedValuesOf("timeZone").includes(request.body.timeZone)
      )
        throw "validation";
      request.state.userSession.timeZone = request.body.timeZone;
      application.database.run(
        sql`
          update "userSessions"
          set "timeZone" = ${request.state.userSession.timeZone}
          where "id" = ${request.state.userSession.id};
        `,
      );
      response.send();
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: "/settings/anonymity-preferred",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseForumConversationMessageAnonymity:
            | "courseForumConversationMessageAnonymityNone"
            | "courseForumConversationMessageAnonymityCourseParticipationRoleStudents"
            | "courseForumConversationMessageAnonymityEveryone";
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (request.state.user === undefined) return;
      if (
        request.body.courseForumConversationMessageAnonymity !==
          "courseForumConversationMessageAnonymityNone" &&
        request.body.courseForumConversationMessageAnonymity !==
          "courseForumConversationMessageAnonymityCourseParticipationRoleStudents" &&
        request.body.courseForumConversationMessageAnonymity !==
          "courseForumConversationMessageAnonymityEveryone"
      )
        throw "validation";
      application.database.run(
        sql`
          update "users"
          set "userAnonymityPreferred" = ${
            request.body.courseForumConversationMessageAnonymity ===
            "courseForumConversationMessageAnonymityNone"
              ? "userAnonymityPreferredNone"
              : request.body.courseForumConversationMessageAnonymity ===
                  "courseForumConversationMessageAnonymityCourseParticipationRoleStudents"
                ? "userAnonymityPreferredCourseParticipationRoleStudents"
                : request.body.courseForumConversationMessageAnonymity ===
                    "courseForumConversationMessageAnonymityEveryone"
                  ? "userAnonymityPreferredEveryone"
                  : (() => {
                      throw new Error();
                    })()
          }
          where "id" = ${request.state.user.id};
        `,
      );
      response.send();
    },
  });
};
