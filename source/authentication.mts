import crypto from "node:crypto";
import * as serverTypes from "radically-straightforward/server";
import cryptoRandomString from "crypto-random-string";
import * as jose from "jose";
import * as SAML from "@node-saml/node-saml";
import sql from "radically-straightforward/sqlite";
import html from "radically-straightforward/html";
import css from "radically-straightforward/css";
import javascript from "radically-straightforward/javascript";
import * as utilities from "radically-straightforward/utilities";
import * as node from "radically-straightforward/node";
import * as cryptography from "radically-straightforward/cryptography";
import * as OTPAuth from "otpauth";
import { Application } from "./application.mjs";

export type ApplicationAuthentication = {
  types: {
    states: {
      Authentication: {
        systemSettings: {
          id: number;
          userRolesWhoMayCreateCourses:
            "userRoleUser" | "userRoleStaff" | "userRoleSystemAdministrator";
        };
        userSession: {
          id: number;
          tokenTokenHash: string;
          user: number;
          lastUsedAt: string;
          needsTwoFactorAuthentication: number;
          timeZone: string;
        };
        user: {
          id: number;
          publicId: string;
          name: string;
          email: string;
          emailVerificationEmail: string | null;
          emailVerificationNonceTokenHash: string | null;
          emailVerificationNonceCreatedAt: string | null;
          passwordPasswordHash: string | null;
          passwordResetNonceTokenHash: string | null;
          passwordResetNonceCreatedAt: string | null;
          twoFactorAuthenticationEnabled: number;
          twoFactorAuthenticationSecretEncrypted: string | null;
          twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
            "userRoleSystemAdministrator" | "userRoleStaff" | "userRoleUser";
          darkMode:
            "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
          sidebarWidth: number;
          emailNotificationsForCourseForumForAllMessages: number;
          emailNotificationsForCourseForumForMessagesIncludingAMention: number;
          emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
          emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
          userAnonymityPreferred:
            | "userAnonymityPreferredNone"
            | "userAnonymityPreferredCourseParticipationRoleStudents"
            | "userAnonymityPreferredEveryone";
          mostRecentlyVisitedCourseParticipation: number | null;
          deleteMyAccountNonceTokenHash: string | null;
          deleteMyAccountNonceCreatedAt: string | null;
          courseAIProviderType:
            "openAI" | "anthropic" | "google" | "openAICompatible" | null;
          courseAIProviderAPIKeyEncrypted: string | null;
          courseAIProviderBaseURL: string | null;
          courseAIProviderModel: string | null;
        };
      };
    };
  };
};

export default async (application: Application): Promise<void> => {
  if (application.userConfiguration.environment === "development")
    application.webServer?.push({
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
          application.database.get(
            sql`
              select true from "sqlite_sequence" where "name" = 'userSessions';
            `,
          ) !== undefined ||
          request.liveConnection
        )
          return;
        const userSessionToken = cryptoRandomString({
          length: 100,
          type: "alphanumeric",
        });
        request.state.userSession = application.database.get<{
          id: number;
          tokenTokenHash: string;
          user: number;
          lastUsedAt: string;
          needsTwoFactorAuthentication: number;
          timeZone: string;
        }>(
          sql`
            select * from "userSessions" where "id" = ${
              application.database.run(
                sql`
                  insert into "userSessions" (
                    "tokenTokenHash",
                    "user",
                    "lastUsedAt",
                    "needsTwoFactorAuthentication",
                    "timeZone"
                  )
                  values (
                    ${cryptography.TokenHash.hash(userSessionToken)},
                    ${1},
                    ${Temporal.Now.instant().toString()},
                    ${Number(false)},
                    ${Temporal.Now.timeZoneId()}
                  );
                `,
              ).lastInsertRowid
            };
          `,
        )!;
        response.setCookie!("session", userSessionToken);
        response.redirect!("/");
      },
    });

  application.webServer?.push({
    handler: (
      request: serverTypes.Request<
        {},
        {},
        { session: string },
        {},
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      request.state.systemSettings = application.database.get<{
        id: number;
        userRolesWhoMayCreateCourses:
          "userRoleUser" | "userRoleStaff" | "userRoleSystemAdministrator";
      }>(
        sql`
          select
            "id",
            "userRolesWhoMayCreateCourses"
          from "systemSettings"
          limit 1;
        `,
      );
      if (request.state.systemSettings === undefined) throw new Error();
      if (typeof request.cookies.session !== "string") {
        if (
          !(
            application.userConfiguration.hostname === "courselore.org" &&
            request.URL.pathname === "/"
          ) &&
          !request.URL.pathname.match(
            new RegExp("(?:^/authentication(?:$|/))|(?:^/homepage$)"),
          ) &&
          !request.liveConnection
        )
          response.redirect!(
            `/authentication?${new URLSearchParams({ redirect: request.URL.pathname + request.URL.search }).toString()}`,
          );
        return;
      }
      request.state.userSession = application.database.get<{
        id: number;
        tokenTokenHash: string;
        user: number;
        lastUsedAt: string;
        needsTwoFactorAuthentication: number;
        timeZone: string;
      }>(
        sql`
          select
            "id",
            "tokenTokenHash",
            "user",
            "lastUsedAt",
            "needsTwoFactorAuthentication",
            "timeZone"
          from "userSessions"
          where "tokenTokenHash" = ${cryptography.TokenHash.hash(request.cookies.session)};
        `,
      );
      if (request.state.userSession === undefined) {
        if (request.liveConnection) return;
        response.deleteCookie!("session");
        if (!request.URL.pathname.match(new RegExp("^/authentication(?:$|/)")))
          response.redirect!(
            `/authentication?${new URLSearchParams({ redirect: request.URL.pathname + request.URL.search }).toString()}`,
          );
        return;
      }
      request.state.user = application.database.get<{
        id: number;
        publicId: string;
        name: string;
        email: string;
        emailVerificationEmail: string | null;
        emailVerificationNonceTokenHash: string | null;
        emailVerificationNonceCreatedAt: string | null;
        passwordPasswordHash: string | null;
        passwordResetNonceTokenHash: string | null;
        passwordResetNonceCreatedAt: string | null;
        twoFactorAuthenticationEnabled: number;
        twoFactorAuthenticationSecretEncrypted: string | null;
        twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
          "userRoleSystemAdministrator" | "userRoleStaff" | "userRoleUser";
        darkMode:
          "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
        sidebarWidth: number;
        emailNotificationsForCourseForumForAllMessages: number;
        emailNotificationsForCourseForumForMessagesIncludingAMention: number;
        emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
        emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
        userAnonymityPreferred:
          | "userAnonymityPreferredNone"
          | "userAnonymityPreferredCourseParticipationRoleStudents"
          | "userAnonymityPreferredEveryone";
        mostRecentlyVisitedCourseParticipation: number | null;
        deleteMyAccountNonceTokenHash: string | null;
        deleteMyAccountNonceCreatedAt: string | null;
        courseAIProviderType:
          "openAI" | "anthropic" | "google" | "openAICompatible" | null;
        courseAIProviderAPIKeyEncrypted: string | null;
        courseAIProviderBaseURL: string | null;
        courseAIProviderModel: string | null;
      }>(
        sql`
          select
            "id",
            "publicId",
            "name",
            "email",
            "emailVerificationEmail",
            "emailVerificationNonceTokenHash",
            "emailVerificationNonceCreatedAt",
            "passwordPasswordHash",
            "passwordResetNonceTokenHash",
            "passwordResetNonceCreatedAt",
            "twoFactorAuthenticationEnabled",
            "twoFactorAuthenticationSecretEncrypted",
            "twoFactorAuthenticationRecoveryCodesPasswordHashes",
            "avatarColor",
            "avatarImage",
            "userRole",
            "darkMode",
            "sidebarWidth",
            "emailNotificationsForCourseForumForAllMessages",
            "emailNotificationsForCourseForumForMessagesIncludingAMention",
            "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
            "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
            "userAnonymityPreferred",
            "mostRecentlyVisitedCourseParticipation",
            "deleteMyAccountNonceTokenHash",
            "deleteMyAccountNonceCreatedAt",
            "courseAIProviderType",
            "courseAIProviderAPIKeyEncrypted",
            "courseAIProviderBaseURL",
            "courseAIProviderModel"
          from "users"
          where "id" = ${request.state.userSession.user};
        `,
      );
      if (request.state.user === undefined) throw new Error();
      if (
        request.state.user.email ===
          request.state.user.emailVerificationEmail &&
        !request.URL.pathname.match(
          new RegExp(
            "(?:^/authentication/email-verification(?:$|/))|(?:^/authentication/sign-out(?:$|/))",
          ),
        )
      ) {
        if (!request.liveConnection)
          response.redirect!(
            `/authentication/email-verification?${new URLSearchParams({
              redirect: request.URL.pathname + request.URL.search,
            }).toString()}`,
          );
        return;
      }
      if (
        Boolean(request.state.userSession.needsTwoFactorAuthentication) &&
        !request.URL.pathname.match(
          new RegExp(
            "(?:^/authentication/sign-in/two-factor-authentication(?:$|/))|(?:^/authentication/sign-out(?:$|/))",
          ),
        )
      ) {
        if (!request.liveConnection)
          response.redirect!(
            `/authentication/sign-in/two-factor-authentication?${new URLSearchParams(
              { redirect: request.URL.pathname + request.URL.search },
            ).toString()}`,
          );
        return;
      }
      request.state.userSession.lastUsedAt = Temporal.Now.instant().toString();
      application.database.run(
        sql`
          update "userSessions"
          set "lastUsedAt" = ${request.state.userSession.lastUsedAt}
          where "id" = ${request.state.userSession.id};
        `,
      );
    },
  });

  if (application.commandLineArguments.values.type === "backgroundJobWorker")
    node.setInterval(
      { duration: Temporal.Duration.from({ hours: 1 }).total("milliseconds") },
      () => {
        application.database.run(
          sql`
            delete from "userSessions" where "lastUsedAt" < ${Temporal.Now.zonedDateTimeISO().subtract({ days: 30 }).toInstant().toString()};
          `,
        );
      },
    );

  application.webServer?.push({
    method: "GET",
    pathname: "/authentication",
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
      if (request.state.user !== undefined) return;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Authentication · Courselore</title>`,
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
                Authentication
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
                  Sign up
                </summary>
                <div
                  type="form"
                  method="POST"
                  action="/authentication/sign-up${request.URL.search}"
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
                  <input
                    type="hidden"
                    name="timeZone"
                    javascript="${javascript`
                      this.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
                    `}"
                  />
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
                        required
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
                      Email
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
                      Password
                    </div>
                    <div
                      css="${css`
                        display: flex;
                      `}"
                    >
                      <input
                        type="password"
                        name="password"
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
                      Password confirmation
                    </div>
                    <div
                      css="${css`
                        display: flex;
                      `}"
                    >
                      <input
                        type="password"
                        required
                        minlength="8"
                        maxlength="2000"
                        class="input--text"
                        css="${css`
                          flex: 1;
                        `}"
                        javascript="${javascript`
                          this.onvalidate = () => {
                            if (this.value !== this.closest('[type~="form"]').querySelector('[name="password"]').value)
                              throw new radicallyStraightforward.ValidationError("“Password” and “Password confirmation” don’t match.");
                          };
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
                      Sign up
                    </button>
                  </div>
                </div>
              </details>
              <details
                javascript="${javascript`
                  this.isModified = false;
                `}"
              >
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
                  Sign in
                </summary>
                <div
                  css="${css`
                    padding: var(--size--0-5rem) var(--size--0rem);
                    display: flex;
                    flex-direction: column;
                    gap: var(--size--0-5rem);
                  `}"
                >
                  <details open>
                    <summary
                      class="button button--rectangle button--transparent"
                      css="${css`
                        font-size: var(--font-size--0-75rem);
                        line-height: var(--font-size--0-75rem--line-height);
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
                      Email & password
                    </summary>
                    <div
                      type="form"
                      method="POST"
                      action="/authentication/sign-in${request.URL.search}"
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
                      <input
                        type="hidden"
                        name="timeZone"
                        javascript="${javascript`
                          this.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
                        `}"
                      />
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
                          Email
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
                          Password
                        </div>
                        <div
                          css="${css`
                            display: flex;
                          `}"
                        >
                          <input
                            type="password"
                            name="password"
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
                        css="${css`
                          font-size: var(--font-size--0-75rem);
                          line-height: var(--font-size--0-75rem--line-height);
                        `}"
                      >
                        <button
                          type="submit"
                          class="button button--rectangle button--blue"
                        >
                          Sign in
                        </button>
                      </div>
                    </div>
                  </details>
                  <details>
                    <summary
                      class="button button--rectangle button--transparent"
                      css="${css`
                        font-size: var(--font-size--0-75rem);
                        line-height: var(--font-size--0-75rem--line-height);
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
                      Forgot password
                    </summary>
                    <div
                      type="form"
                      method="POST"
                      action="/authentication/reset-password${
                        request.URL.search
                      }"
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
                          Email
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
                          Reset password
                        </button>
                      </div>
                    </div>
                  </details>
                  $${
                    application.userConfiguration.saml !== undefined
                      ? html`
                          <details>
                            <summary
                              class="button button--rectangle button--transparent"
                              css="${css`
                                font-size: var(--font-size--0-75rem);
                                line-height: var(--font-size--0-75rem--line-height);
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
                              Institution credentials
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
                              $${application.userConfiguration.saml.identityProviders.map(
                                (identityProvider) => html`
                                  <div>
                                    <a
                                      href="/authentication/saml/initiate?${new URLSearchParams({ ...request.search, idpIssuer: identityProvider.idpIssuer! }).toString()}"
                                      class="link"
                                      >${identityProvider.name}</a
                                    >
                                  </div>
                                `,
                              )}
                            </div>
                          </details>
                        `
                      : html``
                  }
                </div>
              </details>
            </div>
          `,
        }),
      );
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/authentication/sign-up",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          timeZone: string;
          name: string;
          email: string;
          password: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (request.state.user !== undefined) return;
      if (
        typeof request.body.timeZone !== "string" ||
        !Intl.supportedValuesOf("timeZone").includes(request.body.timeZone) ||
        typeof request.body.name !== "string" ||
        request.body.name.trim() === "" ||
        typeof request.body.email !== "string" ||
        !request.body.email.match(utilities.emailRegExp) ||
        typeof request.body.password !== "string" ||
        request.body.password.length < 8
      )
        throw "validation";
      const emailVerificationNonce = cryptoRandomString({
        length: 100,
        type: "numeric",
      });
      const emailVerificationNonceTokenHash = cryptography.TokenHash.hash(
        emailVerificationNonce,
      );
      const passwordPasswordHash = await cryptography.PasswordHash.hash(
        request.body.password,
      );
      application.database.transaction(() => {
        if (
          application.database.get(
            sql`
              select true
              from "users"
              where "email" = ${request.body.email!};
            `,
          ) !== undefined
        ) {
          application.database.backgroundJob({
            type: "email",
            parameters: {
              from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
              to: request.body.email,
              subject: "Tried to sign up with an existing email",
              html: html`
                <p>
                  Someone tried to sign up to Courselore with the following
                  email address that already has an account:
                  <code>${request.body.email!}</code>
                </p>
                <p>
                  If it was you, please sign in instead (if you don’t remember
                  your password use the “Forgot password” feature):
                  <a
                    href="https://${
                      application.userConfiguration.hostname
                    }/authentication${request.URL.search}"
                    >https://${
                      application.userConfiguration.hostname
                    }/authentication${request.URL.search}</a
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
                      body: `Email: ${request.body.email}`,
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
          return;
        }
        request.state.user = application.database.get<{
          id: number;
          publicId: string;
          name: string;
          email: string;
          emailVerificationEmail: string | null;
          emailVerificationNonceTokenHash: string | null;
          emailVerificationNonceCreatedAt: string | null;
          passwordPasswordHash: string | null;
          passwordResetNonceTokenHash: string | null;
          passwordResetNonceCreatedAt: string | null;
          twoFactorAuthenticationEnabled: number;
          twoFactorAuthenticationSecretEncrypted: string | null;
          twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
            "userRoleSystemAdministrator" | "userRoleStaff" | "userRoleUser";
          darkMode:
            "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
          sidebarWidth: number;
          emailNotificationsForCourseForumForAllMessages: number;
          emailNotificationsForCourseForumForMessagesIncludingAMention: number;
          emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
          emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
          userAnonymityPreferred:
            | "userAnonymityPreferredNone"
            | "userAnonymityPreferredCourseParticipationRoleStudents"
            | "userAnonymityPreferredEveryone";
          mostRecentlyVisitedCourseParticipation: number | null;
          deleteMyAccountNonceTokenHash: string | null;
          deleteMyAccountNonceCreatedAt: string | null;
          courseAIProviderType:
            "openAI" | "anthropic" | "google" | "openAICompatible" | null;
          courseAIProviderAPIKeyEncrypted: string | null;
          courseAIProviderBaseURL: string | null;
          courseAIProviderModel: string | null;
        }>(
          sql`
            select * from "users" where "id" = ${
              application.database.run(
                sql`
                  insert into "users" (
                    "publicId",
                    "name",
                    "email",
                    "emailVerificationEmail",
                    "emailVerificationNonceTokenHash",
                    "emailVerificationNonceCreatedAt",
                    "passwordPasswordHash",
                    "passwordResetNonceTokenHash",
                    "passwordResetNonceCreatedAt",
                    "twoFactorAuthenticationEnabled",
                    "twoFactorAuthenticationSecretEncrypted",
                    "twoFactorAuthenticationRecoveryCodesPasswordHashes",
                    "avatarColor",
                    "avatarImage",
                    "userRole",
                    "darkMode",
                    "sidebarWidth",
                    "emailNotificationsForCourseForumForAllMessages",
                    "emailNotificationsForCourseForumForMessagesIncludingAMention",
                    "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
                    "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
                    "userAnonymityPreferred",
                    "mostRecentlyVisitedCourseParticipation",
                    "deleteMyAccountNonceTokenHash",
                    "deleteMyAccountNonceCreatedAt"
                  )
                  values (
                    ${cryptoRandomString({ length: 20, type: "numeric" })},
                    ${request.body.name!},
                    ${request.body.email!},
                    ${request.body.email!},
                    ${emailVerificationNonceTokenHash},
                    ${Temporal.Now.instant().toString()},
                    ${passwordPasswordHash},
                    ${null},
                    ${null},
                    ${Number(false)},
                    ${null},
                    ${null},
                    ${
                      [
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
                      ][Math.floor(Math.random() * 17)]
                    },
                    ${null},
                    ${
                      application.database.get<{ count: number }>(
                        sql`
                          select count(*) as "count" from "users";
                        `,
                      )!.count === 0
                        ? "userRoleSystemAdministrator"
                        : "userRoleUser"
                    },
                    ${"userDarkModeSystem"},
                    ${80 * 4},
                    ${Number(false)},
                    ${Number(true)},
                    ${Number(true)},
                    ${Number(true)},
                    ${"userAnonymityPreferredNone"},
                    ${null},
                    ${null},
                    ${null}
                  );
                `,
              ).lastInsertRowid
            };
          `,
        )!;
        const userSessionToken = cryptoRandomString({
          length: 100,
          type: "alphanumeric",
        });
        request.state.userSession = application.database.get<{
          id: number;
          tokenTokenHash: string;
          user: number;
          lastUsedAt: string;
          needsTwoFactorAuthentication: number;
          timeZone: string;
        }>(
          sql`
            select * from "userSessions" where "id" = ${
              application.database.run(
                sql`
                  insert into "userSessions" (
                    "tokenTokenHash",
                    "user",
                    "lastUsedAt",
                    "needsTwoFactorAuthentication",
                    "timeZone"
                  )
                  values (
                    ${cryptography.TokenHash.hash(userSessionToken)},
                    ${request.state.user.id},
                    ${Temporal.Now.instant().toString()},
                    ${Number(false)},
                    ${request.body.timeZone!}
                  );
                `,
              ).lastInsertRowid
            };
          `,
        )!;
        response.setCookie!("session", userSessionToken);
        application.database.backgroundJob({
          type: "email",
          parameters: {
            from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
            to: request.state.user.email,
            subject: "Email verification",
            html: html`
              <p>
                Someone signed up to Courselore with the following email
                address:
                <code>${request.state.user.email}</code>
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
      });
      response.redirect!(
        `/authentication/email-verification${request.URL.search}`,
        "live-navigation",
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
              "emailVerificationNonceTokenHash" = null,
              "emailVerificationNonceCreatedAt" = null
            where "emailVerificationNonceCreatedAt" < ${Temporal.Now.instant().subtract({ minutes: 15 }).toString()};
          `,
        );
      },
    );

  application.webServer?.push({
    method: "GET",
    pathname: "/authentication/email-verification",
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
        request.state.user === undefined ||
        typeof request.state.user.emailVerificationEmail !== "string"
      )
        return;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Email verification · Courselore</title>`,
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
                Email verification
              </div>
              <p>To continue please check your email.</p>
              <div
                type="form"
                method="POST"
                action="/authentication/email-verification/resend${
                  request.URL.search
                }"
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
                    Email
                  </div>
                  <div
                    css="${css`
                      display: flex;
                    `}"
                  >
                    <input
                      type="email"
                      value="${request.state.user.emailVerificationEmail}"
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
                    line-height: var(--font-size--0-75rem--line-height);
                  `}"
                >
                  $${
                    typeof request.state.user
                      .emailVerificationNonceCreatedAt === "string" &&
                    Temporal.Now.instant().subtract({ minutes: 5 }).toString() <
                      request.state.user.emailVerificationNonceCreatedAt
                      ? html`
                          <p>
                            Wait until
                            ${utilities.formatTime(Temporal.Instant.from(request.state.user.emailVerificationNonceCreatedAt).toZonedDateTimeISO(request.state.userSession!.timeZone).add({ minutes: 6 }))}
                            before you can request a new email verification.
                          </p>
                        `
                      : html`
                          <button
                            type="submit"
                            class="button button--rectangle button--blue"
                          >
                            Send new email verification
                          </button>
                        `
                  }
                </div>
              </div>
            </div>
          `,
        }),
      );
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/authentication/email-verification/resend",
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
        request.state.user === undefined ||
        typeof request.state.user.emailVerificationEmail !== "string"
      )
        return;
      if (
        typeof request.state.user.emailVerificationNonceCreatedAt ===
          "string" &&
        Temporal.Now.instant().subtract({ minutes: 5 }).toString() <
          request.state.user.emailVerificationNonceCreatedAt
      )
        throw "validation";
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
            "emailVerificationNonceTokenHash" = ${request.state.user.emailVerificationNonceTokenHash},
            "emailVerificationNonceCreatedAt" = ${request.state.user.emailVerificationNonceCreatedAt}
          where "id" = ${request.state.user.id};
        `,
      );
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user.emailVerificationEmail,
          subject: "Email verification",
          html: html`
            <p>
              Someone is trying to verify the following email address for an
              account on Courselore:
              <code>${request.state.user.emailVerificationEmail}</code>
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
      response.redirect!(
        `/authentication/email-verification${request.URL.search}`,
      );
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: new RegExp(
      "^/authentication/email-verification/(?<emailVerificationNonce>[0-9]+)$",
    ),
    handler: (
      request: serverTypes.Request<
        { emailVerificationNonce: string },
        { redirect: string },
        {},
        {},
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (typeof request.pathname.emailVerificationNonce !== "string") return;
      if (
        typeof request.search.redirect === "string" &&
        !request.search.redirect.startsWith("/")
      )
        delete request.search.redirect;
      if (
        request.state.user !== undefined &&
        request.state.user.emailVerificationEmail === null
      ) {
        if (!request.liveConnection) {
          response.setFlash!(html`
            <div class="flash--green">The email has already been verified.</div>
          `);
          response.redirect!(request.search.redirect ?? "/");
        }
        return;
      }
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Email verification · Courselore</title>`,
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
                Email verification
              </div>
              $${
                request.state.user === undefined
                  ? html`
                      <div
                        type="form"
                        method="POST"
                        action="/authentication/sign-in?${new URLSearchParams({
                          redirect: `/authentication/email-verification/${
                            request.pathname.emailVerificationNonce
                          }${request.URL.search}`,
                        }).toString()}"
                        css="${css`
                          display: flex;
                          flex-direction: column;
                          gap: var(--size--1rem);
                        `}"
                      >
                        <input
                          type="hidden"
                          name="timeZone"
                          javascript="${javascript`
                            this.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
                          `}"
                        />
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
                            Email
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
                              autofocus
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
                            Password
                          </div>
                          <div
                            css="${css`
                              display: flex;
                            `}"
                          >
                            <input
                              type="password"
                              name="password"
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
                          css="${css`
                            font-size: var(--font-size--0-75rem);
                            line-height: var(--font-size--0-75rem--line-height);
                          `}"
                        >
                          <button
                            type="submit"
                            class="button button--rectangle button--blue"
                          >
                            Sign in
                          </button>
                        </div>
                      </div>
                    `
                  : html`
                      <div
                        type="form"
                        method="POST"
                        action="/authentication/email-verification/${
                          request.pathname.emailVerificationNonce
                        }${request.URL.search}"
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
                            Email
                          </div>
                          <div
                            css="${css`
                              display: flex;
                            `}"
                          >
                            <input
                              type="email"
                              value="${
                                request.state.user.emailVerificationEmail!
                              }"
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
                            line-height: var(--font-size--0-75rem--line-height);
                          `}"
                        >
                          <button
                            type="submit"
                            class="button button--rectangle button--blue"
                          >
                            Verify email
                          </button>
                        </div>
                      </div>
                    `
              }
            </div>
          `,
        }),
      );
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: new RegExp(
      "^/authentication/email-verification/(?<emailVerificationNonce>[0-9]+)$",
    ),
    handler: (
      request: serverTypes.Request<
        { emailVerificationNonce: string },
        { redirect: string },
        {},
        {},
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        typeof request.pathname.emailVerificationNonce !== "string" ||
        request.state.userSession === undefined ||
        request.state.user === undefined ||
        typeof request.state.user.emailVerificationEmail !== "string"
      )
        return;
      if (
        typeof request.search.redirect === "string" &&
        !request.search.redirect.startsWith("/")
      )
        delete request.search.redirect;
      if (
        !cryptography.TokenHash.verify(
          request.state.user.emailVerificationNonceTokenHash ??
            "5235aadf13a5b2b37a277d0022fc8d296721219a1bffa22d2f88383cb577c776",
          request.pathname.emailVerificationNonce,
        ) ||
        typeof request.state.user.emailVerificationNonceTokenHash !== "string"
      ) {
        response.setFlash!(html`
          <div class="flash--red">
            There’s something wrong with this email verification. Please request
            a new email verification.
          </div>
        `);
        response.redirect!(
          `/authentication/email-verification${request.URL.search}`,
        );
        return;
      }
      request.state.user.email = request.state.user.emailVerificationEmail;
      request.state.user.emailVerificationEmail = null;
      request.state.user.emailVerificationNonceTokenHash = null;
      request.state.user.emailVerificationNonceCreatedAt = null;
      application.database.run(
        sql`
          update "users"
          set
            "email" = ${request.state.user.email},
            "emailVerificationEmail" = ${request.state.user.emailVerificationEmail},
            "emailVerificationNonceTokenHash" = ${request.state.user.emailVerificationNonceTokenHash},
            "emailVerificationNonceCreatedAt" = ${request.state.user.emailVerificationNonceCreatedAt}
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
      response.setFlash!(html`
        <div class="flash--green">The email was verified successfully.</div>
      `);
      response.redirect!(request.search.redirect ?? "/");
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/authentication/sign-in",
    handler: async (
      request: serverTypes.Request<
        {},
        { redirect: string },
        {},
        {
          timeZone: string;
          email: string;
          password: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (request.state.user !== undefined) return;
      if (
        typeof request.search.redirect === "string" &&
        !request.search.redirect.startsWith("/")
      )
        delete request.search.redirect;
      if (
        typeof request.body.timeZone !== "string" ||
        !Intl.supportedValuesOf("timeZone").includes(request.body.timeZone) ||
        typeof request.body.email !== "string" ||
        !request.body.email.match(utilities.emailRegExp) ||
        typeof request.body.password !== "string" ||
        request.body.password.length < 8
      )
        throw "validation";
      request.state.user = application.database.get<{
        id: number;
        publicId: string;
        name: string;
        email: string;
        emailVerificationEmail: string | null;
        emailVerificationNonceTokenHash: string | null;
        emailVerificationNonceCreatedAt: string | null;
        passwordPasswordHash: string | null;
        passwordResetNonceTokenHash: string | null;
        passwordResetNonceCreatedAt: string | null;
        twoFactorAuthenticationEnabled: number;
        twoFactorAuthenticationSecretEncrypted: string | null;
        twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
          "userRoleSystemAdministrator" | "userRoleStaff" | "userRoleUser";
        darkMode:
          "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
        sidebarWidth: number;
        emailNotificationsForCourseForumForAllMessages: number;
        emailNotificationsForCourseForumForMessagesIncludingAMention: number;
        emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
        emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
        userAnonymityPreferred:
          | "userAnonymityPreferredNone"
          | "userAnonymityPreferredCourseParticipationRoleStudents"
          | "userAnonymityPreferredEveryone";
        mostRecentlyVisitedCourseParticipation: number | null;
        deleteMyAccountNonceTokenHash: string | null;
        deleteMyAccountNonceCreatedAt: string | null;
        courseAIProviderType:
          "openAI" | "anthropic" | "google" | "openAICompatible" | null;
        courseAIProviderAPIKeyEncrypted: string | null;
        courseAIProviderBaseURL: string | null;
        courseAIProviderModel: string | null;
      }>(
        sql`
          select
            "id",
            "publicId",
            "name",
            "email",
            "emailVerificationEmail",
            "emailVerificationNonceTokenHash",
            "emailVerificationNonceCreatedAt",
            "passwordPasswordHash",
            "passwordResetNonceTokenHash",
            "passwordResetNonceCreatedAt",
            "twoFactorAuthenticationEnabled",
            "twoFactorAuthenticationSecretEncrypted",
            "twoFactorAuthenticationRecoveryCodesPasswordHashes",
            "avatarColor",
            "avatarImage",
            "userRole",
            "darkMode",
            "sidebarWidth",
            "emailNotificationsForCourseForumForAllMessages",
            "emailNotificationsForCourseForumForMessagesIncludingAMention",
            "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
            "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
            "userAnonymityPreferred",
            "mostRecentlyVisitedCourseParticipation",
            "deleteMyAccountNonceTokenHash",
            "deleteMyAccountNonceCreatedAt",
            "courseAIProviderType",
            "courseAIProviderAPIKeyEncrypted",
            "courseAIProviderBaseURL",
            "courseAIProviderModel"
          from "users"
          where "email" = ${request.body.email};
        `,
      );
      if (
        !(await cryptography.PasswordHash.verify(
          request.state.user?.passwordPasswordHash ??
            `{"nonce":"c2558b39a310c68706ca4ba4203074ad","hash":"10deb2c5ad9a229066c25697bb81ec4ec1f641cd2155cb4ee6cce7080ee5709b"}`,
          request.body.password,
        )) ||
        typeof request.state.user?.passwordPasswordHash !== "string"
      ) {
        response.setFlash!(html`
          <div class="flash--red">Invalid email or password.</div>
        `);
        response.redirect!(`/authentication${request.URL.search}`);
        return;
      }
      const userSessionToken = cryptoRandomString({
        length: 100,
        type: "alphanumeric",
      });
      request.state.userSession = application.database.get<{
        id: number;
        tokenTokenHash: string;
        user: number;
        lastUsedAt: string;
        needsTwoFactorAuthentication: number;
        timeZone: string;
      }>(
        sql`
          select * from "userSessions" where "id" = ${
            application.database.run(
              sql`
                insert into "userSessions" (
                  "tokenTokenHash",
                  "user",
                  "lastUsedAt",
                  "needsTwoFactorAuthentication",
                  "timeZone"
                )
                values (
                  ${cryptography.TokenHash.hash(userSessionToken)},
                  ${request.state.user.id},
                  ${Temporal.Now.instant().toString()},
                  ${request.state.user.twoFactorAuthenticationEnabled},
                  ${request.body.timeZone}
                );
              `,
            ).lastInsertRowid
          };
        `,
      )!;
      response.setCookie!("session", userSessionToken);
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user.email,
          subject: "Sign in",
          html: html`
            <p>
              Someone signed in to Courselore with the following email address:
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
      response.redirect!(request.search.redirect ?? "/", "live-navigation");
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: "/authentication/sign-in/two-factor-authentication",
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
        request.state.userSession === undefined ||
        Boolean(request.state.userSession.needsTwoFactorAuthentication) ===
          false ||
        request.state.user === undefined
      )
        return;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Two-factor authentication · Courselore</title>`,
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
                Two-factor authentication
              </div>
              <div
                type="form"
                method="POST"
                action="/authentication/sign-in/two-factor-authentication${
                  request.URL.search
                }"
                css="${css`
                  display: flex;
                  flex-direction: column;
                  gap: var(--size--1rem);
                `}"
              >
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
                  </label>
                  <div
                    css="${css`
                      font-size: var(--font-size--0-75rem);
                      line-height: var(--font-size--0-75rem--line-height);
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
                      Use two-factor authentication recovery code instead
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
                        line-height: var(--font-size--0-75rem--line-height);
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
                      line-height: var(--font-size--0-75rem--line-height);
                      color: light-dark(
                        var(--color--slate--4),
                        var(--color--slate--6)
                      );
                    `}"
                  >
                    The recovery codes have been shown to you when you enabled
                    two-factor authentication. Ten recovery codes have been
                    shown, and you may use any one of them above. Only use a
                    recovery code if you lost the method of two-factor
                    authentication, for example, if you lost your phone. A
                    recovery code may be used only once, and after that you must
                    configure two-factor authentication again.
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
                    Sign in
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
    method: "POST",
    pathname: "/authentication/sign-in/two-factor-authentication",
    handler: async (
      request: serverTypes.Request<
        {},
        { redirect: string },
        {},
        {
          twoFactorAuthenticationCode: string;
          twoFactorAuthenticationRecoveryCode: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        request.state.userSession === undefined ||
        Boolean(request.state.userSession.needsTwoFactorAuthentication) ===
          false ||
        request.state.user === undefined ||
        Boolean(request.state.user.twoFactorAuthenticationEnabled) === false ||
        typeof request.state.user.twoFactorAuthenticationSecretEncrypted !==
          "string" ||
        typeof request.state.user
          .twoFactorAuthenticationRecoveryCodesPasswordHashes !== "string"
      )
        return;
      if (
        typeof request.search.redirect === "string" &&
        !request.search.redirect.startsWith("/")
      )
        delete request.search.redirect;
      if (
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
      const twoFactorAuthenticationSecret =
        cryptography.SymmetricEncryption.decrypt(
          application.applicationConfiguration.secretKey,
          request.state.user.twoFactorAuthenticationSecretEncrypted,
        );
      if (
        (typeof request.body.twoFactorAuthenticationCode === "string" &&
          new OTPAuth.TOTP({
            secret: twoFactorAuthenticationSecret,
          }).validate({
            token: request.body.twoFactorAuthenticationCode,
          }) === null) ||
        (typeof request.body.twoFactorAuthenticationRecoveryCode === "string" &&
          !(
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
          ).includes(true))
      ) {
        response.setFlash!(html`
          <div class="flash--red">
            Invalid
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
        response.redirect!(
          `/authentication/sign-in/two-factor-authentication${request.URL.search}`,
        );
        return;
      }
      request.state.userSession.needsTwoFactorAuthentication = Number(false);
      application.database.run(
        sql`
          update "userSessions"
          set "needsTwoFactorAuthentication" = ${request.state.userSession.needsTwoFactorAuthentication}
          where "id" = ${request.state.userSession.id};
        `,
      );
      if (
        typeof request.body.twoFactorAuthenticationRecoveryCode === "string"
      ) {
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
                Someone used a recovery code and disabled two-factor
                authentication in Courselore for the following email address:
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
            Two-factor authentication was disabled because you used a recovery
            code. Please consider enabling it again.
          </div>
        `);
        response.redirect!("/settings");
        return;
      }
      response.redirect!(request.search.redirect ?? "/");
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/authentication/reset-password",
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
      if (request.state.user !== undefined) return;
      if (
        typeof request.body.email !== "string" ||
        !request.body.email.match(utilities.emailRegExp)
      )
        throw "validation";
      const passwordResetNonce = cryptoRandomString({
        length: 100,
        type: "numeric",
      });
      const passwordResetNonceTokenHash =
        cryptography.TokenHash.hash(passwordResetNonce);
      request.state.user = application.database.get<{
        id: number;
        publicId: string;
        name: string;
        email: string;
        emailVerificationEmail: string | null;
        emailVerificationNonceTokenHash: string | null;
        emailVerificationNonceCreatedAt: string | null;
        passwordPasswordHash: string | null;
        passwordResetNonceTokenHash: string | null;
        passwordResetNonceCreatedAt: string | null;
        twoFactorAuthenticationEnabled: number;
        twoFactorAuthenticationSecretEncrypted: string | null;
        twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
          "userRoleSystemAdministrator" | "userRoleStaff" | "userRoleUser";
        darkMode:
          "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
        sidebarWidth: number;
        emailNotificationsForCourseForumForAllMessages: number;
        emailNotificationsForCourseForumForMessagesIncludingAMention: number;
        emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
        emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
        userAnonymityPreferred:
          | "userAnonymityPreferredNone"
          | "userAnonymityPreferredCourseParticipationRoleStudents"
          | "userAnonymityPreferredEveryone";
        mostRecentlyVisitedCourseParticipation: number | null;
        deleteMyAccountNonceTokenHash: string | null;
        deleteMyAccountNonceCreatedAt: string | null;
        courseAIProviderType:
          "openAI" | "anthropic" | "google" | "openAICompatible" | null;
        courseAIProviderAPIKeyEncrypted: string | null;
        courseAIProviderBaseURL: string | null;
        courseAIProviderModel: string | null;
      }>(
        sql`
          select
            "id",
            "publicId",
            "name",
            "email",
            "emailVerificationEmail",
            "emailVerificationNonceTokenHash",
            "emailVerificationNonceCreatedAt",
            "passwordPasswordHash",
            "passwordResetNonceTokenHash",
            "passwordResetNonceCreatedAt",
            "twoFactorAuthenticationEnabled",
            "twoFactorAuthenticationSecretEncrypted",
            "twoFactorAuthenticationRecoveryCodesPasswordHashes",
            "avatarColor",
            "avatarImage",
            "userRole",
            "darkMode",
            "sidebarWidth",
            "emailNotificationsForCourseForumForAllMessages",
            "emailNotificationsForCourseForumForMessagesIncludingAMention",
            "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
            "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
            "userAnonymityPreferred",
            "mostRecentlyVisitedCourseParticipation",
            "deleteMyAccountNonceTokenHash",
            "deleteMyAccountNonceCreatedAt",
            "courseAIProviderType",
            "courseAIProviderAPIKeyEncrypted",
            "courseAIProviderBaseURL",
            "courseAIProviderModel"
          from "users"
          where "email" = ${request.body.email};
        `,
      );
      if (
        request.state.user !== undefined &&
        (request.state.user.passwordResetNonceCreatedAt === null ||
          request.state.user.passwordResetNonceCreatedAt <
            Temporal.Now.instant().subtract({ minutes: 5 }).toString())
      ) {
        request.state.user.passwordResetNonceTokenHash =
          passwordResetNonceTokenHash;
        request.state.user.passwordResetNonceCreatedAt =
          Temporal.Now.instant().toString();
        application.database.run(
          sql`
            update "users"
            set
              "passwordResetNonceTokenHash" = ${request.state.user.passwordResetNonceTokenHash},
              "passwordResetNonceCreatedAt" = ${request.state.user.passwordResetNonceCreatedAt}
            where "id" = ${request.state.user.id};
          `,
        );
        application.database.backgroundJob({
          type: "email",
          parameters: {
            from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
            to: request.state.user.email,
            subject: "Reset password",
            html: html`
              <p>
                Someone is trying to reset the password for an account on
                Courselore with the following email address:
                <code>${request.state.user.email}</code>
              </p>
              <p>
                If it was you, please reset your password:
                <a
                  href="https://${
                    application.userConfiguration.hostname
                  }/authentication/reset-password/${passwordResetNonce}${request.URL.search}"
                  >https://${
                    application.userConfiguration.hostname
                  }/authentication/reset-password/${passwordResetNonce}${request.URL.search}</a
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
          head: html`<title>Password reset · Courselore</title>`,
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
                Password reset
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
              "passwordResetNonceTokenHash" = null,
              "passwordResetNonceCreatedAt" = null
            where "passwordResetNonceCreatedAt" < ${Temporal.Now.instant().subtract({ minutes: 15 }).toString()};
          `,
        );
      },
    );

  application.webServer?.push({
    method: "GET",
    pathname: new RegExp(
      "^/authentication/reset-password/(?<passwordResetNonce>[0-9]+)$",
    ),
    handler: (
      request: serverTypes.Request<
        { passwordResetNonce: string },
        { redirect: string },
        {},
        {},
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (typeof request.pathname.passwordResetNonce !== "string") return;
      if (
        typeof request.search.redirect === "string" &&
        !request.search.redirect.startsWith("/")
      )
        delete request.search.redirect;
      if (request.state.user !== undefined) {
        if (!request.liveConnection) {
          response.setFlash!(html`
            <div class="flash--red">
              You can’t reset the password because you’re already signed in.
            </div>
          `);
          response.redirect!(request.search.redirect ?? "/");
        }
        return;
      }
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Reset password · Courselore</title>`,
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
                Reset password
              </div>
              <div
                type="form"
                method="POST"
                action="/authentication/reset-password/${request.pathname.passwordResetNonce}${request.URL.search}"
                css="${css`
                  display: flex;
                  flex-direction: column;
                  gap: var(--size--1rem);
                `}"
              >
                <input
                  type="hidden"
                  name="timeZone"
                  javascript="${javascript`
                    this.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
                  `}"
                />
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
                    Password
                  </div>
                  <div
                    css="${css`
                      display: flex;
                    `}"
                  >
                    <input
                      type="password"
                      name="password"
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
                    Password confirmation
                  </div>
                  <div
                    css="${css`
                      display: flex;
                    `}"
                  >
                    <input
                      type="password"
                      required
                      minlength="8"
                      maxlength="2000"
                      class="input--text"
                      css="${css`
                        flex: 1;
                      `}"
                      javascript="${javascript`
                        this.onvalidate = () => {
                          if (this.value !== this.closest('[type~="form"]').querySelector('[name="password"]').value)
                            throw new radicallyStraightforward.ValidationError("“Password” and “Password confirmation” don’t match.");
                        };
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
                    Reset password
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
    method: "POST",
    pathname: new RegExp(
      "^/authentication/reset-password/(?<passwordResetNonce>[0-9]+)$",
    ),
    handler: async (
      request: serverTypes.Request<
        { passwordResetNonce: string },
        { redirect: string },
        {},
        {
          timeZone: string;
          password: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        typeof request.pathname.passwordResetNonce !== "string" ||
        request.state.user !== undefined
      )
        return;
      if (
        typeof request.body.timeZone !== "string" ||
        !Intl.supportedValuesOf("timeZone").includes(request.body.timeZone) ||
        typeof request.body.password !== "string" ||
        request.body.password.length < 8
      )
        throw "validation";
      if (
        typeof request.search.redirect === "string" &&
        !request.search.redirect.startsWith("/")
      )
        delete request.search.redirect;
      const passwordPasswordHash = await cryptography.PasswordHash.hash(
        request.body.password,
      );
      request.state.user = application.database.get<{
        id: number;
        publicId: string;
        name: string;
        email: string;
        emailVerificationEmail: string | null;
        emailVerificationNonceTokenHash: string | null;
        emailVerificationNonceCreatedAt: string | null;
        passwordPasswordHash: string | null;
        passwordResetNonceTokenHash: string | null;
        passwordResetNonceCreatedAt: string | null;
        twoFactorAuthenticationEnabled: number;
        twoFactorAuthenticationSecretEncrypted: string | null;
        twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
          "userRoleSystemAdministrator" | "userRoleStaff" | "userRoleUser";
        darkMode:
          "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
        sidebarWidth: number;
        emailNotificationsForCourseForumForAllMessages: number;
        emailNotificationsForCourseForumForMessagesIncludingAMention: number;
        emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
        emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
        userAnonymityPreferred:
          | "userAnonymityPreferredNone"
          | "userAnonymityPreferredCourseParticipationRoleStudents"
          | "userAnonymityPreferredEveryone";
        mostRecentlyVisitedCourseParticipation: number | null;
        deleteMyAccountNonceTokenHash: string | null;
        deleteMyAccountNonceCreatedAt: string | null;
        courseAIProviderType:
          "openAI" | "anthropic" | "google" | "openAICompatible" | null;
        courseAIProviderAPIKeyEncrypted: string | null;
        courseAIProviderBaseURL: string | null;
        courseAIProviderModel: string | null;
      }>(
        sql`
          select
            "id",
            "publicId",
            "name",
            "email",
            "emailVerificationEmail",
            "emailVerificationNonceTokenHash",
            "emailVerificationNonceCreatedAt",
            "passwordPasswordHash",
            "passwordResetNonceTokenHash",
            "passwordResetNonceCreatedAt",
            "twoFactorAuthenticationEnabled",
            "twoFactorAuthenticationSecretEncrypted",
            "twoFactorAuthenticationRecoveryCodesPasswordHashes",
            "avatarColor",
            "avatarImage",
            "userRole",
            "darkMode",
            "sidebarWidth",
            "emailNotificationsForCourseForumForAllMessages",
            "emailNotificationsForCourseForumForMessagesIncludingAMention",
            "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
            "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
            "userAnonymityPreferred",
            "mostRecentlyVisitedCourseParticipation",
            "deleteMyAccountNonceTokenHash",
            "deleteMyAccountNonceCreatedAt",
            "courseAIProviderType",
            "courseAIProviderAPIKeyEncrypted",
            "courseAIProviderBaseURL",
            "courseAIProviderModel"
          from "users"
          where "passwordResetNonceTokenHash" = ${cryptography.TokenHash.hash(
            request.pathname.passwordResetNonce,
          )};
        `,
      );
      if (request.state.user === undefined) {
        response.setFlash!(html`
          <div class="flash--red">
            There’s something wrong with this password reset. Please request a
            new password reset.
          </div>
        `);
        response.redirect!(`/authentication${request.URL.search}`);
        return;
      }
      request.state.user.passwordPasswordHash = passwordPasswordHash;
      request.state.user.passwordResetNonceTokenHash = null;
      request.state.user.passwordResetNonceCreatedAt = null;
      application.database.run(
        sql`
          update "users"
          set
            "passwordPasswordHash" = ${request.state.user.passwordPasswordHash},
            "passwordResetNonceTokenHash" = ${request.state.user.passwordResetNonceTokenHash},
            "passwordResetNonceCreatedAt" = ${request.state.user.passwordResetNonceCreatedAt}
          where "id" = ${request.state.user.id};
        `,
      );
      application.database.run(
        sql`
          delete from "userSessions" where "user" = ${request.state.user.id};
        `,
      );
      const userSessionToken = cryptoRandomString({
        length: 100,
        type: "alphanumeric",
      });
      request.state.userSession = application.database.get<{
        id: number;
        tokenTokenHash: string;
        user: number;
        lastUsedAt: string;
        needsTwoFactorAuthentication: number;
        timeZone: string;
      }>(
        sql`
          select * from "userSessions" where "id" = ${
            application.database.run(
              sql`
                insert into "userSessions" (
                  "tokenTokenHash",
                  "user",
                  "lastUsedAt",
                  "needsTwoFactorAuthentication",
                  "timeZone"
                )
                values (
                  ${cryptography.TokenHash.hash(userSessionToken)},
                  ${request.state.user.id},
                  ${Temporal.Now.instant().toString()},
                  ${request.state.user.twoFactorAuthenticationEnabled},
                  ${request.body.timeZone}
                );
              `,
            ).lastInsertRowid
          };
        `,
      )!;
      response.setCookie!("session", userSessionToken);
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user.email,
          subject: "Password has been reset",
          html: html`
            <p>
              Someone reset the password for an account on Courselore with the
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
        <div class="flash--green">The password was reset successfully.</div>
      `);
      response.redirect!(request.search.redirect ?? "/", "live-navigation");
    },
  });

  const ltiLaunches = new Set<{
    platform: NonNullable<
      Application["userConfiguration"]["lti"]
    >["platforms"][number];
    stateTokenHash: string;
    nonceTokenHash: string;
    createdAt: string;
  }>();

  if (application.commandLineArguments.values.type === "webServer")
    node.setInterval(
      {
        duration: Temporal.Duration.from({ minutes: 5 }).total("milliseconds"),
        firstRun: "delayed",
      },
      () => {
        for (const launch of ltiLaunches)
          if (
            launch.createdAt <
            Temporal.Now.instant().subtract({ minutes: 5 }).toString()
          )
            ltiLaunches.delete(launch);
      },
    );

  application.webServer?.push({
    method: "GET",
    pathname: "/authentication/lti/keyset",
    handler: async (request, response) => {
      if (application.userConfiguration.lti === undefined) return;
      const publicKeyJWK = crypto
        .createPublicKey(application.userConfiguration.lti.publicKey)
        .export({ format: "jwk" });
      response
        .setHeader("Content-Type", "application/json; charset=utf-8")
        .send(
          JSON.stringify({
            keys: [
              {
                ...publicKeyJWK,
                kid: await jose.calculateJwkThumbprint(publicKeyJWK),
                use: "sig",
                alg: "RS256",
              },
            ],
          }),
        );
    },
  });

  application.webServer?.push({
    method: /^GET|POST$/,
    pathname: "/authentication/lti/initiate",
    handler: (
      request: serverTypes.Request<
        {},
        {
          iss: string;
          client_id: string;
          lti_deployment_id: string;
          target_link_uri: string;
          login_hint: string;
          lti_message_hint: string;
        },
        {},
        {
          iss: string;
          client_id: string;
          lti_deployment_id: string;
          target_link_uri: string;
          login_hint: string;
          lti_message_hint: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        application.userConfiguration.lti === undefined ||
        request.liveConnection
      )
        return;
      const requestBody =
        request.method === "GET" ? request.search : request.body;
      const platform = application.userConfiguration.lti?.platforms.find(
        (platform) =>
          requestBody.iss === platform.platformId &&
          (requestBody.client_id === undefined ||
            requestBody.client_id === platform.clientId),
      );
      if (
        platform === undefined ||
        requestBody.target_link_uri !==
          `https://${application.userConfiguration.hostname}/authentication/lti/callback` ||
        typeof requestBody.login_hint !== "string"
      )
        throw "validation";
      const state = cryptoRandomString({
        length: 100,
        type: "numeric",
      });
      const nonce = cryptoRandomString({
        length: 100,
        type: "numeric",
      });
      ltiLaunches.add({
        platform,
        stateTokenHash: cryptography.TokenHash.hash(state),
        nonceTokenHash: cryptography.TokenHash.hash(nonce),
        createdAt: Temporal.Now.instant().toString(),
      });
      const redirect = `${platform.authenticationRequestURL}?${new URLSearchParams(
        {
          response_type: "id_token",
          scope: "openid",
          client_id: platform.clientId,
          redirect_uri: `https://${application.userConfiguration.hostname}/authentication/lti/callback`,
          login_hint: requestBody.login_hint,
          state,
          response_mode: "form_post",
          nonce,
          prompt: "none",
          ...(typeof requestBody.lti_message_hint === "string"
            ? { lti_message_hint: requestBody.lti_message_hint }
            : {}),
        },
      ).toString()}`;
      if (request.headers["sec-fetch-dest"] === "iframe") {
        response
          .setHeader(
            "Content-Security-Policy",
            "default-src 'none'; manifest-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors *",
          )
          .setHeader("X-Frame-Options", "ALLOW")
          .send(html`
            <!doctype html>
            <html>
              <body>
                <a href="${redirect}" target="_blank"
                  >Open Courselore in a new tab</a
                >
              </body>
            </html>
          `);
        return;
      }
      response.redirect!(redirect);
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/authentication/lti/callback",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          state: string;
          id_token: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        typeof request.body.state !== "string" ||
        typeof request.body.id_token !== "string"
      )
        throw "validation";
      const stateTokenHash = cryptography.TokenHash.hash(request.body.state);
      const launch = [...ltiLaunches].find(
        (launch) => stateTokenHash === launch.stateTokenHash,
      );
      if (launch === undefined) throw "validation";
      ltiLaunches.delete(launch);
      let idToken: jose.JWTPayload;
      try {
        idToken = (
          await jose.jwtVerify(
            request.body.id_token,
            jose.createRemoteJWKSet(new URL(launch.platform.publicKeysetURL)),
            {
              algorithms: ["RS256"],
              issuer: launch.platform.platformId,
              audience: launch.platform.clientId,
            },
          )
        ).payload;
      } catch {
        throw "validation";
      }
      if (
        typeof idToken.nonce !== "string" ||
        !cryptography.TokenHash.verify(launch.nonceTokenHash, idToken.nonce) ||
        (idToken.azp !== undefined &&
          idToken.azp !== launch.platform.clientId) ||
        idToken["https://purl.imsglobal.org/spec/lti/claim/message_type"] !==
          "LtiResourceLinkRequest" ||
        idToken["https://purl.imsglobal.org/spec/lti/claim/version"] !==
          "1.3.0" ||
        idToken["https://purl.imsglobal.org/spec/lti/claim/target_link_uri"] !==
          `https://${application.userConfiguration.hostname}/authentication/lti/callback` ||
        typeof idToken.email !== "string" ||
        !idToken.email.match(utilities.emailRegExp) ||
        !launch.platform.domains.some((domain) =>
          `.${(idToken.email as string).split("@")[1]}`.endsWith(`.${domain}`),
        ) ||
        typeof idToken.name !== "string" ||
        idToken.name.trim() === "" ||
        typeof (
          idToken["https://purl.imsglobal.org/spec/lti/claim/context"] as any
        )?.id !== "string" ||
        typeof (
          idToken[
            "https://purl.imsglobal.org/spec/lti-nrps/claim/namesroleservice"
          ] as any
        )?.context_memberships_url !== "string" ||
        !Array.isArray(
          (
            idToken[
              "https://purl.imsglobal.org/spec/lti-nrps/claim/namesroleservice"
            ] as any
          )?.service_versions,
        ) ||
        !(
          idToken[
            "https://purl.imsglobal.org/spec/lti-nrps/claim/namesroleservice"
          ] as any
        )?.service_versions.includes("2.0")
      )
        throw "validation";
      if (request.state.user === undefined) {
        application.database.transaction(() => {
          request.state.user =
            application.database.get<{
              id: number;
              publicId: string;
              name: string;
              email: string;
              emailVerificationEmail: string | null;
              emailVerificationNonceTokenHash: string | null;
              emailVerificationNonceCreatedAt: string | null;
              passwordPasswordHash: string | null;
              passwordResetNonceTokenHash: string | null;
              passwordResetNonceCreatedAt: string | null;
              twoFactorAuthenticationEnabled: number;
              twoFactorAuthenticationSecretEncrypted: string | null;
              twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
              darkMode:
                "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
              sidebarWidth: number;
              emailNotificationsForCourseForumForAllMessages: number;
              emailNotificationsForCourseForumForMessagesIncludingAMention: number;
              emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
              emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
              userAnonymityPreferred:
                | "userAnonymityPreferredNone"
                | "userAnonymityPreferredCourseParticipationRoleStudents"
                | "userAnonymityPreferredEveryone";
              mostRecentlyVisitedCourseParticipation: number | null;
              deleteMyAccountNonceTokenHash: string | null;
              deleteMyAccountNonceCreatedAt: string | null;
              courseAIProviderType:
                "openAI" | "anthropic" | "google" | "openAICompatible" | null;
              courseAIProviderAPIKeyEncrypted: string | null;
              courseAIProviderBaseURL: string | null;
              courseAIProviderModel: string | null;
            }>(
              sql`
                select
                  "id",
                  "publicId",
                  "name",
                  "email",
                  "emailVerificationEmail",
                  "emailVerificationNonceTokenHash",
                  "emailVerificationNonceCreatedAt",
                  "passwordPasswordHash",
                  "passwordResetNonceTokenHash",
                  "passwordResetNonceCreatedAt",
                  "twoFactorAuthenticationEnabled",
                  "twoFactorAuthenticationSecretEncrypted",
                  "twoFactorAuthenticationRecoveryCodesPasswordHashes",
                  "avatarColor",
                  "avatarImage",
                  "userRole",
                  "darkMode",
                  "sidebarWidth",
                  "emailNotificationsForCourseForumForAllMessages",
                  "emailNotificationsForCourseForumForMessagesIncludingAMention",
                  "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
                  "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
                  "userAnonymityPreferred",
                  "mostRecentlyVisitedCourseParticipation",
                  "deleteMyAccountNonceTokenHash",
                  "deleteMyAccountNonceCreatedAt",
                  "courseAIProviderType",
                  "courseAIProviderAPIKeyEncrypted",
                  "courseAIProviderBaseURL",
                  "courseAIProviderModel"
                from "users"
                where "email" = ${idToken.email as string};
              `,
            ) ??
            application.database.get<{
              id: number;
              publicId: string;
              name: string;
              email: string;
              emailVerificationEmail: string | null;
              emailVerificationNonceTokenHash: string | null;
              emailVerificationNonceCreatedAt: string | null;
              passwordPasswordHash: string | null;
              passwordResetNonceTokenHash: string | null;
              passwordResetNonceCreatedAt: string | null;
              twoFactorAuthenticationEnabled: number;
              twoFactorAuthenticationSecretEncrypted: string | null;
              twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
              darkMode:
                "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
              sidebarWidth: number;
              emailNotificationsForCourseForumForAllMessages: number;
              emailNotificationsForCourseForumForMessagesIncludingAMention: number;
              emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
              emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
              userAnonymityPreferred:
                | "userAnonymityPreferredNone"
                | "userAnonymityPreferredCourseParticipationRoleStudents"
                | "userAnonymityPreferredEveryone";
              mostRecentlyVisitedCourseParticipation: number | null;
              deleteMyAccountNonceTokenHash: string | null;
              deleteMyAccountNonceCreatedAt: string | null;
              courseAIProviderType:
                "openAI" | "anthropic" | "google" | "openAICompatible" | null;
              courseAIProviderAPIKeyEncrypted: string | null;
              courseAIProviderBaseURL: string | null;
              courseAIProviderModel: string | null;
            }>(
              sql`
                select * from "users" where "id" = ${
                  application.database.run(
                    sql`
                      insert into "users" (
                        "publicId",
                        "name",
                        "email",
                        "emailVerificationEmail",
                        "emailVerificationNonceTokenHash",
                        "emailVerificationNonceCreatedAt",
                        "passwordPasswordHash",
                        "passwordResetNonceTokenHash",
                        "passwordResetNonceCreatedAt",
                        "twoFactorAuthenticationEnabled",
                        "twoFactorAuthenticationSecretEncrypted",
                        "twoFactorAuthenticationRecoveryCodesPasswordHashes",
                        "avatarColor",
                        "avatarImage",
                        "userRole",
                        "darkMode",
                        "sidebarWidth",
                        "emailNotificationsForCourseForumForAllMessages",
                        "emailNotificationsForCourseForumForMessagesIncludingAMention",
                        "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
                        "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
                        "userAnonymityPreferred",
                        "mostRecentlyVisitedCourseParticipation",
                        "deleteMyAccountNonceTokenHash",
                        "deleteMyAccountNonceCreatedAt"
                      )
                      values (
                        ${cryptoRandomString({ length: 20, type: "numeric" })},
                        ${idToken.name as string},
                        ${idToken.email as string},
                        ${null},
                        ${null},
                        ${null},
                        ${null},
                        ${null},
                        ${null},
                        ${Number(false)},
                        ${null},
                        ${null},
                        ${
                          [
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
                          ][Math.floor(Math.random() * 17)]
                        },
                        ${null},
                        ${
                          application.database.get<{ count: number }>(
                            sql`
                              select count(*) as "count" from "users";
                            `,
                          )!.count === 0
                            ? "userRoleSystemAdministrator"
                            : "userRoleUser"
                        },
                        ${"userDarkModeSystem"},
                        ${80 * 4},
                        ${Number(false)},
                        ${Number(true)},
                        ${Number(true)},
                        ${Number(true)},
                        ${"userAnonymityPreferredNone"},
                        ${null},
                        ${null},
                        ${null}
                      );
                    `,
                  ).lastInsertRowid
                };
              `,
            )!;
        });
        const userSessionToken = cryptoRandomString({
          length: 100,
          type: "alphanumeric",
        });
        request.state.userSession = application.database.get<{
          id: number;
          tokenTokenHash: string;
          user: number;
          lastUsedAt: string;
          needsTwoFactorAuthentication: number;
          timeZone: string;
        }>(
          sql`
            select * from "userSessions" where "id" = ${
              application.database.run(
                sql`
                  insert into "userSessions" (
                    "tokenTokenHash",
                    "user",
                    "lastUsedAt",
                    "needsTwoFactorAuthentication",
                    "timeZone"
                  )
                  values (
                    ${cryptography.TokenHash.hash(userSessionToken)},
                    ${request.state.user!.id},
                    ${Temporal.Now.instant().toString()},
                    ${Number(false)},
                    ${"UTC"}
                  );
                `,
              ).lastInsertRowid
            };
          `,
        )!;
        response.setCookie!("session", userSessionToken);
        application.database.backgroundJob({
          type: "email",
          parameters: {
            from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
            to: request.state.user!.email,
            subject: "Sign in",
            html: html`
              <p>
                Someone signed in to Courselore with the following email
                address:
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
      }
      const courseParticipationRole =
        Array.isArray(
          idToken["https://purl.imsglobal.org/spec/lti/claim/roles"],
        ) &&
        (idToken["https://purl.imsglobal.org/spec/lti/claim/roles"].includes(
          "http://purl.imsglobal.org/vocab/lis/v2/membership#Instructor",
        ) ||
          idToken["https://purl.imsglobal.org/spec/lti/claim/roles"].includes(
            "Instructor",
          ))
          ? "courseParticipationRoleInstructor"
          : "courseParticipationRoleStudent";
      const course = application.database.get<{
        id: number;
        publicId: string;
        name: string;
        information: string | null;
        invitationLinkCourseParticipationRoleInstructorsEnabled: number;
        invitationLinkCourseParticipationRoleInstructorsTokenEncrypted: string;
        invitationLinkCourseParticipationRoleStudentsEnabled: number;
        invitationLinkCourseParticipationRoleStudentsTokenEncrypted: string;
        courseForumConversationRequiresTagging: number;
        courseParticipationRoleStudentsAnonymityAllowed:
          | "courseParticipationRoleStudentsAnonymityAllowedNone"
          | "courseParticipationRoleStudentsAnonymityAllowedCourseParticipationRoleStudents"
          | "courseParticipationRoleStudentsAnonymityAllowedEveryone";
        courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages: number;
        courseState: "courseStateActive" | "courseStateArchived";
        courseForumConversationsNextPublicId: number;
        ltiPlatformId: string | null;
        ltiClientId: string | null;
        ltiContextId: string | null;
        ltiNamesAndRoleProvisioningServicesURL: string | null;
      }>(
        sql`
          select
            "id",
            "publicId",
            "name",
            "information",
            "invitationLinkCourseParticipationRoleInstructorsEnabled",
            "invitationLinkCourseParticipationRoleInstructorsTokenEncrypted",
            "invitationLinkCourseParticipationRoleStudentsEnabled",
            "invitationLinkCourseParticipationRoleStudentsTokenEncrypted",
            "courseForumConversationRequiresTagging",
            "courseParticipationRoleStudentsAnonymityAllowed",
            "courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages",
            "courseState",
            "courseForumConversationsNextPublicId",
            "ltiPlatformId",
            "ltiClientId",
            "ltiContextId",
            "ltiNamesAndRoleProvisioningServicesURL"
          from "courses"
          where
            "ltiPlatformId" = ${launch.platform.platformId} and
            "ltiClientId" = ${launch.platform.clientId} and
            "ltiContextId" = ${
              (
                idToken[
                  "https://purl.imsglobal.org/spec/lti/claim/context"
                ] as any
              ).id
            };
        `,
      );
      if (course === undefined) {
        if (courseParticipationRole === "courseParticipationRoleInstructor")
          response.send(
            application.layouts.main({
              request,
              response,
              head: html`
                <title>
                  Connect a Learning Management System (LMS) course with a
                  Courselore course · Courselore
                </title>
              `,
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
                    Connect a Learning Management System (LMS) course with a
                    Courselore course
                  </div>
                  $${(() => {
                    const courses = application.database.all<{
                      id: number;
                      publicId: string;
                      name: string;
                      information: string | null;
                    }>(
                      sql`
                        select
                          "courses"."id" as "id",
                          "courses"."publicId" as "publicId",
                          "courses"."name" as "name",
                          "courses"."information" as "information"
                        from "courses"
                        join "courseParticipations" on
                          "courses"."id" = "courseParticipations"."course" and
                          "courseParticipations"."user" = ${request.state.user!.id} and
                          "courseParticipations"."courseParticipationRole" = 'courseParticipationRoleInstructor'
                        where
                          "courses"."courseState" = 'courseStateActive' and
                          "courses"."ltiPlatformId" is null
                        order by "courseParticipations"."id" desc;
                      `,
                    );
                    const mayCreateANewCourse =
                      request.state.systemSettings !== undefined &&
                      ((request.state.systemSettings
                        .userRolesWhoMayCreateCourses === "userRoleUser" &&
                        (request.state.user!.userRole === "userRoleUser" ||
                          request.state.user!.userRole === "userRoleStaff" ||
                          request.state.user!.userRole ===
                            "userRoleSystemAdministrator")) ||
                        (request.state.systemSettings
                          .userRolesWhoMayCreateCourses === "userRoleStaff" &&
                          (request.state.user!.userRole === "userRoleStaff" ||
                            request.state.user!.userRole ===
                              "userRoleSystemAdministrator")) ||
                        (request.state.systemSettings
                          .userRolesWhoMayCreateCourses ===
                          "userRoleSystemAdministrator" &&
                          request.state.user!.userRole ===
                            "userRoleSystemAdministrator")) &&
                      typeof (
                        idToken[
                          "https://purl.imsglobal.org/spec/lti/claim/context"
                        ] as any
                      )?.title === "string";
                    return html`
                      $${
                        0 < courses.length
                          ? courses.map(
                              (course) => html`
                                <div
                                  key="course-selector ${course.publicId}"
                                  type="form"
                                  method="PATCH"
                                  action="/courses/${course.publicId}/settings/participations/lti"
                                >
                                  <input
                                    type="hidden"
                                    name="ltiPlatformId"
                                    value="${launch.platform.platformId}"
                                  />
                                  <input
                                    type="hidden"
                                    name="ltiClientId"
                                    value="${launch.platform.clientId}"
                                  />
                                  <input
                                    type="hidden"
                                    name="ltiContextId"
                                    value="${
                                      (
                                        idToken[
                                          "https://purl.imsglobal.org/spec/lti/claim/context"
                                        ] as any
                                      ).id
                                    }"
                                  />
                                  <input
                                    type="hidden"
                                    name="ltiNamesAndRoleProvisioningServicesURL"
                                    value="${
                                      (
                                        idToken[
                                          "https://purl.imsglobal.org/spec/lti-nrps/claim/namesroleservice"
                                        ] as any
                                      ).context_memberships_url
                                    }"
                                  />
                                  <button
                                    type="submit"
                                    class="button button--rectangle button--transparent"
                                  >
                                    <div
                                      css="${css`
                                        font-weight: var(--font-weight--500);
                                      `}"
                                    >
                                      ${course.name}
                                    </div>
                                    $${
                                      typeof course.information === "string"
                                        ? html`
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
                                              ${course.information}
                                            </div>
                                          `
                                        : html``
                                    }
                                  </button>
                                </div>
                              `,
                            )
                          : html``
                      }
                      $${
                        0 < courses.length && mayCreateANewCourse
                          ? html`<hr class="separator" />`
                          : html``
                      }
                      $${
                        mayCreateANewCourse
                          ? html`
                              <div type="form" method="POST" action="/courses">
                                <input
                                  type="hidden"
                                  name="name"
                                  value="${
                                    (
                                      idToken[
                                        "https://purl.imsglobal.org/spec/lti/claim/context"
                                      ] as any
                                    ).title
                                  }"
                                />
                                <input
                                  type="hidden"
                                  name="ltiPlatformId"
                                  value="${launch.platform.platformId}"
                                />
                                <input
                                  type="hidden"
                                  name="ltiClientId"
                                  value="${launch.platform.clientId}"
                                />
                                <input
                                  type="hidden"
                                  name="ltiContextId"
                                  value="${
                                    (
                                      idToken[
                                        "https://purl.imsglobal.org/spec/lti/claim/context"
                                      ] as any
                                    ).id
                                  }"
                                />
                                <input
                                  type="hidden"
                                  name="ltiNamesAndRoleProvisioningServicesURL"
                                  value="${
                                    (
                                      idToken[
                                        "https://purl.imsglobal.org/spec/lti-nrps/claim/namesroleservice"
                                      ] as any
                                    ).context_memberships_url
                                  }"
                                />
                                <button
                                  type="submit"
                                  class="button button--rectangle button--blue"
                                >
                                  Create a new course:
                                  “${
                                    (
                                      idToken[
                                        "https://purl.imsglobal.org/spec/lti/claim/context"
                                      ] as any
                                    ).title
                                  }”
                                </button>
                              </div>
                            `
                          : html``
                      }
                      $${
                        courses.length === 0 && !mayCreateANewCourse
                          ? html`
                              <div>
                                You need to have a course in Courselore before
                                you can connect a Learning Management System
                                (LMS) course a with it. Please contact the
                                system administrator.
                              </div>
                            `
                          : html``
                      }
                    `;
                  })()}
                </div>
              `,
            }),
          );
        else if (courseParticipationRole === "courseParticipationRoleStudent")
          response.send(
            application.layouts.main({
              request,
              response,
              head: html`
                <title>Course configuration error · Courselore</title>
              `,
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
                    Course configuration error
                  </div>
                  <div>
                    This is an issue with setting up the integration between
                    your Learning Management System (LMS) and Courselore. Please
                    contact your course instructors.
                  </div>
                </div>
              `,
            }),
          );
        return;
      }
      application.database.transaction(() => {
        course.ltiNamesAndRoleProvisioningServicesURL = (
          idToken[
            "https://purl.imsglobal.org/spec/lti-nrps/claim/namesroleservice"
          ] as any
        ).context_memberships_url;
        application.database.run(
          sql`
            update "courses"
            set "ltiNamesAndRoleProvisioningServicesURL" = ${course.ltiNamesAndRoleProvisioningServicesURL}
            where "id" = ${course.id};
          `,
        );
        if (
          application.database.get(
            sql`
              select true
              from "courseParticipations"
              where
                "user" = ${request.state.user!.id} and
                "course" = ${course.id};
            `,
          ) === undefined
        )
          application.database.run(
            sql`
              insert into "courseParticipations" (
                "publicId",
                "user",
                "course",
                "courseParticipationRole",
                "decorationColor",
                "mostRecentlyVisitedMode",
                "mostRecentlyVisitedCourseForumConversation"
              )
              values (
                ${cryptoRandomString({ length: 20, type: "numeric" })},
                ${request.state.user!.id},
                ${course.id},
                ${courseParticipationRole},
                ${
                  [
                    "red",
                    "orange",
                    "amber",
                    "yellow",
                    "lime",
                    "green",
                    "emerald",
                    "teal",
                    "cyan",
                    "violet",
                    "purple",
                    "fuchsia",
                    "pink",
                    "rose",
                  ][
                    application.database.get<{ count: number }>(
                      sql`
                        select count(*) as "count"
                        from "courseParticipations"
                        where "user" = ${request.state.user!.id};
                      `,
                    )!.count % 14
                  ]
                },
                ${"courseForum"},
                ${null}
              );
            `,
          );
      });
      response.redirect!(`/courses/${course.publicId}`);
    },
  });

  const samlFlows = new Set<{
    identityProvider: NonNullable<
      Application["userConfiguration"]["saml"]
    >["identityProviders"][number];
    identityProviderSAML: SAML.SAML;
    relayStateTokenHash: string;
    requestSearch: { redirect?: string };
    createdAt: string;
  }>();

  if (application.commandLineArguments.values.type === "webServer")
    node.setInterval(
      {
        duration: Temporal.Duration.from({ minutes: 5 }).total("milliseconds"),
        firstRun: "delayed",
      },
      () => {
        for (const flow of samlFlows)
          if (
            flow.createdAt <
            Temporal.Now.instant().subtract({ minutes: 5 }).toString()
          )
            samlFlows.delete(flow);
      },
    );

  application.webServer?.push({
    method: "GET",
    pathname: "/authentication/saml/metadata",
    handler: (request, response) => {
      if (application.userConfiguration.saml === undefined) return;
      response.setHeader("Content-Type", "application/xml; charset=utf-8").send(
        SAML.generateServiceProviderMetadata({
          issuer: `https://${application.userConfiguration.hostname}/authentication/saml/metadata`,
          callbackUrl: `https://${application.userConfiguration.hostname}/authentication/saml/assertion-consumer-service`,
          privateKey: application.userConfiguration.saml.privateKey,
          publicCerts: application.userConfiguration.saml.certificate,
          decryptionPvk: application.userConfiguration.saml.privateKey,
          decryptionCert: application.userConfiguration.saml.certificate,
          signMetadata: true,
          signatureAlgorithm: "sha256",
          digestAlgorithm: "sha256",
        }),
      );
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: "/authentication/saml/initiate",
    handler: async (
      request: serverTypes.Request<
        {},
        { idpIssuer: string },
        {},
        {},
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        application.userConfiguration.saml === undefined ||
        typeof request.search.idpIssuer !== "string" ||
        request.state.user !== undefined ||
        request.liveConnection
      )
        return;
      const identityProvider =
        application.userConfiguration.saml.identityProviders.find(
          (identityProvider) =>
            request.search.idpIssuer === identityProvider.idpIssuer,
        );
      if (identityProvider === undefined) throw "validation";
      const identityProviderSAML = new SAML.SAML({
        ...identityProvider,
        issuer: `https://${application.userConfiguration.hostname}/authentication/saml/metadata`,
        callbackUrl: `https://${application.userConfiguration.hostname}/authentication/saml/assertion-consumer-service`,
        privateKey: application.userConfiguration.saml.privateKey,
        publicCert: application.userConfiguration.saml.certificate,
        decryptionPvk: application.userConfiguration.saml.privateKey,
        signMetadata: true,
        signatureAlgorithm: "sha256",
        digestAlgorithm: "sha256",
      });
      const relayState = cryptoRandomString({
        length: 100,
        type: "numeric",
      });
      samlFlows.add({
        identityProvider,
        identityProviderSAML,
        relayStateTokenHash: cryptography.TokenHash.hash(relayState),
        requestSearch: request.search as any,
        createdAt: Temporal.Now.instant().toString(),
      });
      response.redirect!(
        await identityProviderSAML.getAuthorizeUrlAsync(
          relayState,
          undefined,
          {},
        ),
      );
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/authentication/saml/assertion-consumer-service",
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          RelayState: string;
          SAMLResponse: string;
        },
        Application["types"]["states"]["Authentication"]
      >,
      response,
    ) => {
      if (
        typeof request.body.RelayState !== "string" ||
        typeof request.body.SAMLResponse !== "string"
      )
        throw "validation";
      const relayStateTokenHash = cryptography.TokenHash.hash(
        request.body.RelayState,
      );
      const flow = [...samlFlows].find(
        (flow) => relayStateTokenHash === flow.relayStateTokenHash,
      );
      if (flow === undefined) throw "validation";
      samlFlows.delete(flow);
      if (
        typeof flow.requestSearch.redirect === "string" &&
        !flow.requestSearch.redirect.startsWith("/")
      )
        delete flow.requestSearch.redirect;
      if (request.state.user !== undefined) {
        response.redirect!(flow.requestSearch.redirect ?? "/");
        return;
      }
      let userData: { email: string; name: string };
      try {
        const samlResponse =
          await flow.identityProviderSAML.validatePostResponseAsync({
            SAMLResponse: request.body.SAMLResponse,
          });
        if (
          samlResponse.loggedOut !== false ||
          samlResponse.profile === undefined ||
          samlResponse.profile === null ||
          samlResponse.profile.issuer !== flow.identityProvider.idpIssuer
        )
          throw new Error();
        userData = flow.identityProvider.userData(samlResponse.profile);
        if (
          typeof userData.email !== "string" ||
          !userData.email.match(utilities.emailRegExp) ||
          !flow.identityProvider.domains.some((domain) =>
            `.${userData.email.split("@")[1]}`.endsWith(`.${domain}`),
          ) ||
          typeof userData.name !== "string" ||
          userData.name.trim() === ""
        )
          throw new Error();
      } catch (error) {
        request.log("ERROR", String(error));
        response.setFlash!(html`
          <div class="flash--red">
            Something went wrong. Please try signing in again.
          </div>
        `);
        response.redirect!(
          `/authentication?${new URLSearchParams(flow.requestSearch).toString()}`,
        );
        return;
      }
      application.database.transaction(() => {
        request.state.user =
          application.database.get<{
            id: number;
            publicId: string;
            name: string;
            email: string;
            emailVerificationEmail: string | null;
            emailVerificationNonceTokenHash: string | null;
            emailVerificationNonceCreatedAt: string | null;
            passwordPasswordHash: string | null;
            passwordResetNonceTokenHash: string | null;
            passwordResetNonceCreatedAt: string | null;
            twoFactorAuthenticationEnabled: number;
            twoFactorAuthenticationSecretEncrypted: string | null;
            twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
              "userRoleSystemAdministrator" | "userRoleStaff" | "userRoleUser";
            darkMode:
              "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
            sidebarWidth: number;
            emailNotificationsForCourseForumForAllMessages: number;
            emailNotificationsForCourseForumForMessagesIncludingAMention: number;
            emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
            emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
            userAnonymityPreferred:
              | "userAnonymityPreferredNone"
              | "userAnonymityPreferredCourseParticipationRoleStudents"
              | "userAnonymityPreferredEveryone";
            mostRecentlyVisitedCourseParticipation: number | null;
            deleteMyAccountNonceTokenHash: string | null;
            deleteMyAccountNonceCreatedAt: string | null;
            courseAIProviderType:
              "openAI" | "anthropic" | "google" | "openAICompatible" | null;
            courseAIProviderAPIKeyEncrypted: string | null;
            courseAIProviderBaseURL: string | null;
            courseAIProviderModel: string | null;
          }>(
            sql`
              select
                "id",
                "publicId",
                "name",
                "email",
                "emailVerificationEmail",
                "emailVerificationNonceTokenHash",
                "emailVerificationNonceCreatedAt",
                "passwordPasswordHash",
                "passwordResetNonceTokenHash",
                "passwordResetNonceCreatedAt",
                "twoFactorAuthenticationEnabled",
                "twoFactorAuthenticationSecretEncrypted",
                "twoFactorAuthenticationRecoveryCodesPasswordHashes",
                "avatarColor",
                "avatarImage",
                "userRole",
                "darkMode",
                "sidebarWidth",
                "emailNotificationsForCourseForumForAllMessages",
                "emailNotificationsForCourseForumForMessagesIncludingAMention",
                "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
                "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
                "userAnonymityPreferred",
                "mostRecentlyVisitedCourseParticipation",
                "deleteMyAccountNonceTokenHash",
                "deleteMyAccountNonceCreatedAt",
                "courseAIProviderType",
                "courseAIProviderAPIKeyEncrypted",
                "courseAIProviderBaseURL",
                "courseAIProviderModel"
              from "users"
              where "email" = ${userData.email};
            `,
          ) ??
          application.database.get<{
            id: number;
            publicId: string;
            name: string;
            email: string;
            emailVerificationEmail: string | null;
            emailVerificationNonceTokenHash: string | null;
            emailVerificationNonceCreatedAt: string | null;
            passwordPasswordHash: string | null;
            passwordResetNonceTokenHash: string | null;
            passwordResetNonceCreatedAt: string | null;
            twoFactorAuthenticationEnabled: number;
            twoFactorAuthenticationSecretEncrypted: string | null;
            twoFactorAuthenticationRecoveryCodesPasswordHashes: string | null;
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
              "userRoleSystemAdministrator" | "userRoleStaff" | "userRoleUser";
            darkMode:
              "userDarkModeSystem" | "userDarkModeLight" | "userDarkModeDark";
            sidebarWidth: number;
            emailNotificationsForCourseForumForAllMessages: number;
            emailNotificationsForCourseForumForMessagesIncludingAMention: number;
            emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated: number;
            emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted: number;
            userAnonymityPreferred:
              | "userAnonymityPreferredNone"
              | "userAnonymityPreferredCourseParticipationRoleStudents"
              | "userAnonymityPreferredEveryone";
            mostRecentlyVisitedCourseParticipation: number | null;
            deleteMyAccountNonceTokenHash: string | null;
            deleteMyAccountNonceCreatedAt: string | null;
            courseAIProviderType:
              "openAI" | "anthropic" | "google" | "openAICompatible" | null;
            courseAIProviderAPIKeyEncrypted: string | null;
            courseAIProviderBaseURL: string | null;
            courseAIProviderModel: string | null;
          }>(
            sql`
              select * from "users" where "id" = ${
                application.database.run(
                  sql`
                    insert into "users" (
                      "publicId",
                      "name",
                      "email",
                      "emailVerificationEmail",
                      "emailVerificationNonceTokenHash",
                      "emailVerificationNonceCreatedAt",
                      "passwordPasswordHash",
                      "passwordResetNonceTokenHash",
                      "passwordResetNonceCreatedAt",
                      "twoFactorAuthenticationEnabled",
                      "twoFactorAuthenticationSecretEncrypted",
                      "twoFactorAuthenticationRecoveryCodesPasswordHashes",
                      "avatarColor",
                      "avatarImage",
                      "userRole",
                      "darkMode",
                      "sidebarWidth",
                      "emailNotificationsForCourseForumForAllMessages",
                      "emailNotificationsForCourseForumForMessagesIncludingAMention",
                      "emailNotificationsForCourseForumForMessagesInConversationsInWhichYouParticipated",
                      "emailNotificationsForCourseForumForMessagesInConversationsThatYouStarted",
                      "userAnonymityPreferred",
                      "mostRecentlyVisitedCourseParticipation",
                      "deleteMyAccountNonceTokenHash",
                      "deleteMyAccountNonceCreatedAt"
                    )
                    values (
                      ${cryptoRandomString({ length: 20, type: "numeric" })},
                      ${userData.name},
                      ${userData.email},
                      ${null},
                      ${null},
                      ${null},
                      ${null},
                      ${null},
                      ${null},
                      ${Number(false)},
                      ${null},
                      ${null},
                      ${
                        [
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
                        ][Math.floor(Math.random() * 17)]
                      },
                      ${null},
                      ${
                        application.database.get<{ count: number }>(
                          sql`
                            select count(*) as "count" from "users";
                          `,
                        )!.count === 0
                          ? "userRoleSystemAdministrator"
                          : "userRoleUser"
                      },
                      ${"userDarkModeSystem"},
                      ${80 * 4},
                      ${Number(false)},
                      ${Number(true)},
                      ${Number(true)},
                      ${Number(true)},
                      ${"userAnonymityPreferredNone"},
                      ${null},
                      ${null},
                      ${null}
                    );
                  `,
                ).lastInsertRowid
              };
            `,
          )!;
      });
      const userSessionToken = cryptoRandomString({
        length: 100,
        type: "alphanumeric",
      });
      request.state.userSession = application.database.get<{
        id: number;
        tokenTokenHash: string;
        user: number;
        lastUsedAt: string;
        needsTwoFactorAuthentication: number;
        timeZone: string;
      }>(
        sql`
          select * from "userSessions" where "id" = ${
            application.database.run(
              sql`
                insert into "userSessions" (
                  "tokenTokenHash",
                  "user",
                  "lastUsedAt",
                  "needsTwoFactorAuthentication",
                  "timeZone"
                )
                values (
                  ${cryptography.TokenHash.hash(userSessionToken)},
                  ${request.state.user!.id},
                  ${Temporal.Now.instant().toString()},
                  ${Number(false)},
                  ${"UTC"}
                );
              `,
            ).lastInsertRowid
          };
        `,
      )!;
      response.setCookie!("session", userSessionToken);
      application.database.backgroundJob({
        type: "email",
        parameters: {
          from: `"Courselore" <${application.userConfiguration.email.send.from}>`,
          to: request.state.user!.email,
          subject: "Sign in",
          html: html`
            <p>
              Someone signed in to Courselore with the following email address:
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
      response.redirect!(flow.requestSearch.redirect ?? "/");
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: "/authentication/sign-out",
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
      if (request.state.userSession === undefined) return;
      application.database.run(
        sql`
          delete from "userSessions" where "id" = ${request.state.userSession.id};
        `,
      );
      response.deleteCookie!("session");
      response.redirect!("/", "live-navigation");
    },
  });
};
