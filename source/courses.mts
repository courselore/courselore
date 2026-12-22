import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import * as serverTypes from "radically-straightforward/server";
import * as cryptography from "radically-straightforward/cryptography";
import QRCode from "qrcode";
import natural from "natural";
import * as unpdf from "unpdf";
import * as langChainTextSplitters from "@langchain/textsplitters";
import cryptoRandomString from "crypto-random-string";
import emailAddresses from "email-addresses";
import * as jose from "jose";
import sql from "radically-straightforward/sqlite";
import html, { HTML } from "radically-straightforward/html";
import css from "radically-straightforward/css";
import javascript from "radically-straightforward/javascript";
import * as utilities from "radically-straightforward/utilities";
import { Application } from "./application.mjs";

export type ApplicationCourses = {
  types: {
    states: {
      Course: Application["types"]["states"]["Authentication"] & {
        course: {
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
          courseAIEnabled: number;
          courseAIProviderType:
            "openAI" | "anthropic" | "google" | "openAICompatible" | null;
          courseAIProviderAPIKeyEncrypted: string | null;
          courseAIProviderBaseURL: string | null;
          courseAIProviderModel: string | null;
        };
        courseParticipation: {
          id: number;
          publicId: string;
          courseParticipationRole:
            | "courseParticipationRoleInstructor"
            | "courseParticipationRoleStudent";
          decorationColor:
            | "red"
            | "orange"
            | "amber"
            | "yellow"
            | "lime"
            | "green"
            | "emerald"
            | "teal"
            | "cyan"
            | "violet"
            | "purple"
            | "fuchsia"
            | "pink"
            | "rose";
          mostRecentlyVisitedMode:
            "courseForum" | "courseAI" | "courseSettings";
          mostRecentlyVisitedCourseForumConversation: number | null;
        };
        courseForumConversationsTags: {
          id: number;
          publicId: string;
          name: string;
          privateToCourseParticipationRoleInstructors: number;
        }[];
      };
    };
  };
};

export default async (application: Application): Promise<void> => {
  application.webServer?.push({
    method: "GET",
    pathname: "/courses/new",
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
        request.state.user === undefined ||
        !(
          (request.state.systemSettings.userRolesWhoMayCreateCourses ===
            "userRoleUser" &&
            (request.state.user.userRole === "userRoleUser" ||
              request.state.user.userRole === "userRoleStaff" ||
              request.state.user.userRole === "userRoleSystemAdministrator")) ||
          (request.state.systemSettings.userRolesWhoMayCreateCourses ===
            "userRoleStaff" &&
            (request.state.user.userRole === "userRoleStaff" ||
              request.state.user.userRole === "userRoleSystemAdministrator")) ||
          (request.state.systemSettings.userRolesWhoMayCreateCourses ===
            "userRoleSystemAdministrator" &&
            request.state.user.userRole === "userRoleSystemAdministrator")
        )
      )
        return;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html` <title>New course · Courselore</title> `,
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
                New course
              </div>
              <div
                type="form"
                method="POST"
                action="/courses"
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
                    Name
                  </div>
                  <div css="${css` display: flex; `}">
                    <input
                      type="text"
                      name="name"
                      required
                      maxlength="2000"
                      class="input--text"
                      css="${css` flex: 1; `}"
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
                    Create course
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
    pathname: "/courses",
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          name: string;
          ltiPlatformId: string;
          ltiClientId: string;
          ltiContextId: string;
          ltiNamesAndRoleProvisioningServicesURL: string;
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.systemSettings === undefined ||
        request.state.user === undefined ||
        !(
          (request.state.systemSettings.userRolesWhoMayCreateCourses ===
            "userRoleUser" &&
            (request.state.user.userRole === "userRoleUser" ||
              request.state.user.userRole === "userRoleStaff" ||
              request.state.user.userRole === "userRoleSystemAdministrator")) ||
          (request.state.systemSettings.userRolesWhoMayCreateCourses ===
            "userRoleStaff" &&
            (request.state.user.userRole === "userRoleStaff" ||
              request.state.user.userRole === "userRoleSystemAdministrator")) ||
          (request.state.systemSettings.userRolesWhoMayCreateCourses ===
            "userRoleSystemAdministrator" &&
            request.state.user.userRole === "userRoleSystemAdministrator")
        )
      )
        return;
      if (
        typeof request.body.name !== "string" ||
        request.body.name.trim() === "" ||
        !(
          (request.body.ltiPlatformId === undefined &&
            request.body.ltiClientId === undefined &&
            request.body.ltiContextId === undefined &&
            request.body.ltiNamesAndRoleProvisioningServicesURL ===
              undefined) ||
          (typeof request.body.ltiPlatformId === "string" &&
            typeof request.body.ltiClientId === "string" &&
            typeof request.body.ltiContextId === "string" &&
            typeof request.body.ltiNamesAndRoleProvisioningServicesURL ===
              "string")
        ) ||
        (typeof request.body.ltiPlatformId === "string" &&
          request.body.ltiPlatformId.trim() === "") ||
        (typeof request.body.ltiClientId === "string" &&
          request.body.ltiClientId.trim() === "") ||
        (typeof request.body.ltiContextId === "string" &&
          request.body.ltiContextId.trim() === "") ||
        (typeof request.body.ltiNamesAndRoleProvisioningServicesURL ===
          "string" &&
          (() => {
            try {
              new URL(request.body.ltiNamesAndRoleProvisioningServicesURL);
              return false;
            } catch {
              return true;
            }
          })())
      )
        throw "validation";
      request.state.course = application.database.get<{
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
        courseAIEnabled: number;
        courseAIProviderType:
          "openAI" | "anthropic" | "google" | "openAICompatible" | null;
        courseAIProviderAPIKeyEncrypted: string | null;
        courseAIProviderBaseURL: string | null;
        courseAIProviderModel: string | null;
      }>(sql`
        select
          *
        from
          "courses"
        where
          "id" = ${application.database.run(sql`
            insert into
              "courses" (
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
                "ltiNamesAndRoleProvisioningServicesURL",
                "courseAIEnabled"
              )
            values
              (
                ${cryptoRandomString({ length: 10, type: "numeric" })},
                ${request.body.name},
                ${null},
                ${Number(true)},
                ${cryptography.SymmetricEncryption.encrypt(
                  application.applicationConfiguration.secretKey,
                  cryptoRandomString({ length: 20, type: "numeric" }),
                )},
                ${Number(true)},
                ${cryptography.SymmetricEncryption.encrypt(
                  application.applicationConfiguration.secretKey,
                  cryptoRandomString({ length: 20, type: "numeric" }),
                )},
                ${Number(true)},
                ${"courseParticipationRoleStudentsAnonymityAllowedCourseParticipationRoleStudents"},
                ${Number(true)},
                ${"courseStateActive"},
                ${1},
                ${request.body.ltiPlatformId ?? null},
                ${request.body.ltiClientId ?? null},
                ${request.body.ltiContextId ?? null},
                ${request.body.ltiNamesAndRoleProvisioningServicesURL ?? null},
                ${Number(false)}
              );
          `).lastInsertRowid};
      `)!;
      request.state.courseParticipation = application.database.get<{
        id: number;
        publicId: string;
        courseParticipationRole:
          | "courseParticipationRoleInstructor"
          | "courseParticipationRoleStudent";
        decorationColor:
          | "red"
          | "orange"
          | "amber"
          | "yellow"
          | "lime"
          | "green"
          | "emerald"
          | "teal"
          | "cyan"
          | "violet"
          | "purple"
          | "fuchsia"
          | "pink"
          | "rose";
        mostRecentlyVisitedMode: "courseForum" | "courseAI" | "courseSettings";
        mostRecentlyVisitedCourseForumConversation: number | null;
      }>(sql`
        select
          *
        from
          "courseParticipations"
        where
          "id" = ${application.database.run(sql`
            insert into
              "courseParticipations" (
                "publicId",
                "user",
                "course",
                "courseParticipationRole",
                "decorationColor",
                "mostRecentlyVisitedMode",
                "mostRecentlyVisitedCourseForumConversation"
              )
            values
              (
                ${cryptoRandomString({ length: 20, type: "numeric" })},
                ${request.state.user.id},
                ${request.state.course.id},
                ${"courseParticipationRoleInstructor"},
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
                  "violet",
                  "purple",
                  "fuchsia",
                  "pink",
                  "rose",
                ][
                  application.database.get<{ count: number }>(sql`
                    select
                      count(*) as "count"
                    from
                      "courseParticipations"
                    where
                      "user" = ${request.state.user.id};
                  `)!.count % 14
                ]},
                ${"courseSettings"},
                ${null}
              );
          `).lastInsertRowid};
      `)!;
      response.redirect!(`/courses/${request.state.course.publicId}`);
    },
  });

  application.webServer?.push({
    pathname: new RegExp("^/courses/(?<coursePublicId>[0-9]+)(?:$|/)"),
    handler: (
      request: serverTypes.Request<
        { coursePublicId: string },
        {},
        {},
        {},
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        typeof request.pathname.coursePublicId !== "string" ||
        request.state.user === undefined
      )
        return;
      request.state.course = application.database.get<{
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
        courseAIEnabled: number;
        courseAIProviderType:
          "openAI" | "anthropic" | "google" | "openAICompatible" | null;
        courseAIProviderAPIKeyEncrypted: string | null;
        courseAIProviderBaseURL: string | null;
        courseAIProviderModel: string | null;
      }>(sql`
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
          "ltiNamesAndRoleProvisioningServicesURL",
          "courseAIEnabled",
          "courseAIProviderType",
          "courseAIProviderAPIKeyEncrypted",
          "courseAIProviderBaseURL",
          "courseAIProviderModel"
        from
          "courses"
        where
          "publicId" = ${request.pathname.coursePublicId};
      `);
      if (request.state.course === undefined) return;
      request.state.courseParticipation = application.database.get<{
        id: number;
        publicId: string;
        courseParticipationRole:
          | "courseParticipationRoleInstructor"
          | "courseParticipationRoleStudent";
        decorationColor:
          | "red"
          | "orange"
          | "amber"
          | "yellow"
          | "lime"
          | "green"
          | "emerald"
          | "teal"
          | "cyan"
          | "violet"
          | "purple"
          | "fuchsia"
          | "pink"
          | "rose";
        mostRecentlyVisitedMode: "courseForum" | "courseAI" | "courseSettings";
        mostRecentlyVisitedCourseForumConversation: number | null;
      }>(sql`
        select
          "id",
          "publicId",
          "courseParticipationRole",
          "decorationColor",
          "mostRecentlyVisitedMode",
          "mostRecentlyVisitedCourseForumConversation"
        from
          "courseParticipations"
        where
          "user" = ${request.state.user.id}
          and "course" = ${request.state.course.id};
      `);
      if (request.state.courseParticipation === undefined) {
        delete request.state.course;
        return;
      }
      application.database.run(sql`
        update "users"
        set
          "mostRecentlyVisitedCourseParticipation" = ${request.state
            .courseParticipation.id}
        where
          "id" = ${request.state.user.id};
      `);
      request.state.courseForumConversationsTags = application.database.all<{
        id: number;
        publicId: string;
        name: string;
        privateToCourseParticipationRoleInstructors: number;
      }>(sql`
        select
          "id",
          "publicId",
          "name",
          "privateToCourseParticipationRoleInstructors"
        from
          "courseForumConversationsTags"
        where
          "course" = ${request.state.course.id} ${request.state
            .courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
            ? sql`
                and "privateToCourseParticipationRoleInstructors" = ${Number(
                  false,
                )}
              `
            : sql``}
        order by
          "order" asc;
      `);
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: new RegExp("^/courses/(?<coursePublicId>[0-9]+)$"),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.liveConnection
      )
        return;
      response.redirect!(
        `/courses/${request.state.course.publicId}/${
          request.state.courseParticipation.mostRecentlyVisitedMode ===
            "courseForum" ||
          (request.state.courseParticipation.mostRecentlyVisitedMode ===
            "courseAI" &&
            Boolean(request.state.course.courseAIEnabled) === false)
            ? "forum"
            : request.state.courseParticipation.mostRecentlyVisitedMode ===
                "courseAI"
              ? "ai"
              : request.state.courseParticipation.mostRecentlyVisitedMode ===
                  "courseSettings"
                ? "settings"
                : (() => {
                    throw new Error();
                  })()
        }`,
      );
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: new RegExp("^/courses/(?<coursePublicId>[0-9]+)/settings$"),
    handler: async (
      request: serverTypes.Request<
        {},
        { section: string },
        {},
        {},
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseForumConversationsTags === undefined
      )
        return;
      application.database.run(sql`
        update "courseParticipations"
        set
          "mostRecentlyVisitedMode" = ${"courseSettings"}
        where
          "id" = ${request.state.courseParticipation.id};
      `);
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`
            <title>
              Course settings · ${request.state.course.name} · Courselore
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
                Course settings
              </div>
              $${request.state.courseParticipation.courseParticipationRole ===
              "courseParticipationRoleInstructor"
                ? html`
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
                        General settings
                      </summary>
                      <div
                        type="form"
                        method="PATCH"
                        action="/courses/${request.state.course
                          .publicId}/settings/general-settings"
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
                            Name
                          </div>
                          <div css="${css` display: flex; `}">
                            <input
                              type="text"
                              name="name"
                              value="${request.state.course.name}"
                              required
                              maxlength="2000"
                              class="input--text"
                              css="${css` flex: 1; `}"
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
                            Information
                          </div>
                          <div css="${css` display: flex; `}">
                            <input
                              type="text"
                              name="information"
                              placeholder="Year / Term / Institution / Code / …"
                              value="${request.state.course.information ?? ""}"
                              maxlength="2000"
                              class="input--text"
                              css="${css` flex: 1; `}"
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
                            Update general settings
                          </button>
                        </div>
                      </div>
                    </details>
                    <details key="courseParticipations">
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
                        Course participants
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
                            Invitation links
                          </summary>
                          <div
                            type="form"
                            method="PATCH"
                            action="/courses/${request.state.course
                              .publicId}/settings/invitation-links"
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
                            $${await (async () => {
                              const invitationLinkCourseParticipationRoleInstructorsToken =
                                cryptography.SymmetricEncryption.decrypt(
                                  application.applicationConfiguration
                                    .secretKey,
                                  request.state.course!
                                    .invitationLinkCourseParticipationRoleInstructorsTokenEncrypted,
                                );
                              return html`
                                <div
                                  key="invitationLink"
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
                                      type="checkbox"
                                      name="invitationLinkCourseParticipationRoleInstructorsEnabled"
                                      $${Boolean(
                                        request.state.course!
                                          .invitationLinkCourseParticipationRoleInstructorsEnabled,
                                      )
                                        ? html`checked`
                                        : html``}
                                      class="input--checkbox"
                                    />  Invitation link for instructors
                                  </label>
                                  <input
                                    key="invitationLinkToken--hide--input"
                                    type="text"
                                    value="https://${application
                                      .userConfiguration
                                      .hostname}/courses/${request.state.course!
                                      .publicId}/invitations/${"*".repeat(
                                      invitationLinkCourseParticipationRoleInstructorsToken.length,
                                    )}"
                                    readonly
                                    class="input--text"
                                    css="${css`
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
                                  <input
                                    key="invitationLinkToken--show--input"
                                    type="text"
                                    value="https://${application
                                      .userConfiguration
                                      .hostname}/courses/${request.state.course!
                                      .publicId}/invitations/${invitationLinkCourseParticipationRoleInstructorsToken}"
                                    readonly
                                    hidden
                                    class="input--text"
                                    css="${css`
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
                                        const popover =
                                          radicallyStraightforward.popover({
                                            element: this,
                                            trigger: "none",
                                          });
                                        this.onclick = async () => {
                                          await navigator.clipboard.writeText(
                                            ${`https://${
                                              application.userConfiguration
                                                .hostname
                                            }/courses/${
                                              request.state.course!.publicId
                                            }/invitations/${
                                              invitationLinkCourseParticipationRoleInstructorsToken
                                            }`},
                                          );
                                          popover.showPopover();
                                          await utilities.sleep(1000);
                                          popover.hidePopover();
                                        };
                                      `}"
                                    >
                                      Copy
                                    </button>
                                    <div type="popover">Copied</div>
                                    <button
                                      key="invitationLinkToken--show--button"
                                      type="button"
                                      class="button button--rectangle button--transparent"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--hide--input"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--show--input"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--show--button"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--hide--button"]',
                                          ).hidden = false;
                                        };
                                      `}"
                                    >
                                      Show
                                    </button>
                                    <button
                                      key="invitationLinkToken--hide--button"
                                      type="button"
                                      hidden
                                      class="button button--rectangle button--transparent"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--hide--input"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--show--input"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--show--button"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--hide--button"]',
                                          ).hidden = true;
                                        };
                                      `}"
                                    >
                                      Hide
                                    </button>
                                    <button
                                      key="invitationLinkToken--QRCode--show--button"
                                      type="button"
                                      class="button button--rectangle button--transparent"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--show--input"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--show--button"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--hide--button"]',
                                          ).hidden = false;
                                        };
                                      `}"
                                    >
                                      Show QR code
                                    </button>
                                    <button
                                      key="invitationLinkToken--QRCode--hide--button"
                                      type="button"
                                      hidden
                                      class="button button--rectangle button--transparent"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--show--input"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--show--button"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--hide--button"]',
                                          ).hidden = true;
                                        };
                                      `}"
                                    >
                                      Hide QR code
                                    </button>
                                    <div>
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
                                        Renew
                                      </button>
                                      <div
                                        type="form popover"
                                        method="POST"
                                        action="/courses/${request.state.course!
                                          .publicId}/settings/invitation-links/renew"
                                        css="${css`
                                          display: flex;
                                          flex-direction: column;
                                          gap: var(--size--0-5rem);
                                        `}"
                                      >
                                        <input
                                          type="hidden"
                                          name="renewInvitationLinkCourseParticipationRoleInstructorsToken"
                                          value="true"
                                        />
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
                                              var(--color--red--5),
                                              var(--color--red--5)
                                            );
                                          `}"
                                        >
                                          <i
                                            class="bi bi-exclamation-triangle-fill"
                                          ></i
                                          > The existing invitation link will
                                          become invalid and a new invitation
                                          link will be created. Only renew the
                                          invitation link if it has been
                                          distributed to people who shouldn’t
                                          have access to it.
                                        </div>
                                        <div>
                                          <button
                                            type="submit"
                                            class="button button--rectangle button--red"
                                            css="${css`
                                              font-size: var(
                                                --font-size--0-75rem
                                              );
                                              line-height: var(
                                                --font-size--0-75rem--line-height
                                              );
                                            `}"
                                          >
                                            Renew invitation link
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <div
                                    key="invitationLinkToken--QRCode--show--input"
                                    hidden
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
                                        await QRCode.toString(
                                          `https://${
                                            application.userConfiguration
                                              .hostname
                                          }/courses/${
                                            request.state.course!.publicId
                                          }/invitations/${
                                            invitationLinkCourseParticipationRoleInstructorsToken
                                          }`,
                                          { type: "svg", margin: 0 },
                                        )
                                      )
                                        .replace("#000000", "currentColor")
                                        .replace("#ffffff", "transparent")}
                                    </div>
                                  </div>
                                </div>
                              `;
                            })()}
                            $${await (async () => {
                              const invitationLinkCourseParticipationRoleStudentsToken =
                                cryptography.SymmetricEncryption.decrypt(
                                  application.applicationConfiguration
                                    .secretKey,
                                  request.state.course!
                                    .invitationLinkCourseParticipationRoleStudentsTokenEncrypted,
                                );
                              return html`
                                <div
                                  key="invitationLink"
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
                                      type="checkbox"
                                      name="invitationLinkCourseParticipationRoleStudentsEnabled"
                                      $${Boolean(
                                        request.state.course!
                                          .invitationLinkCourseParticipationRoleStudentsEnabled,
                                      )
                                        ? html`checked`
                                        : html``}
                                      class="input--checkbox"
                                    />  Invitation link for students
                                  </label>
                                  <input
                                    key="invitationLinkToken--hide--input"
                                    type="text"
                                    value="https://${application
                                      .userConfiguration
                                      .hostname}/courses/${request.state.course!
                                      .publicId}/invitations/${"*".repeat(
                                      invitationLinkCourseParticipationRoleStudentsToken.length,
                                    )}"
                                    readonly
                                    class="input--text"
                                    css="${css`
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
                                  <input
                                    key="invitationLinkToken--show--input"
                                    type="text"
                                    value="https://${application
                                      .userConfiguration
                                      .hostname}/courses/${request.state.course!
                                      .publicId}/invitations/${invitationLinkCourseParticipationRoleStudentsToken}"
                                    readonly
                                    hidden
                                    class="input--text"
                                    css="${css`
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
                                        const popover =
                                          radicallyStraightforward.popover({
                                            element: this,
                                            trigger: "none",
                                          });
                                        this.onclick = async () => {
                                          await navigator.clipboard.writeText(
                                            ${`https://${
                                              application.userConfiguration
                                                .hostname
                                            }/courses/${
                                              request.state.course!.publicId
                                            }/invitations/${
                                              invitationLinkCourseParticipationRoleStudentsToken
                                            }`},
                                          );
                                          popover.showPopover();
                                          await utilities.sleep(1000);
                                          popover.hidePopover();
                                        };
                                      `}"
                                    >
                                      Copy
                                    </button>
                                    <div type="popover">Copied</div>
                                    <button
                                      key="invitationLinkToken--show--button"
                                      type="button"
                                      class="button button--rectangle button--transparent"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--hide--input"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--show--input"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--show--button"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--hide--button"]',
                                          ).hidden = false;
                                        };
                                      `}"
                                    >
                                      Show
                                    </button>
                                    <button
                                      key="invitationLinkToken--hide--button"
                                      type="button"
                                      hidden
                                      class="button button--rectangle button--transparent"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--hide--input"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--show--input"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--show--button"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--hide--button"]',
                                          ).hidden = true;
                                        };
                                      `}"
                                    >
                                      Hide
                                    </button>
                                    <button
                                      key="invitationLinkToken--QRCode--show--button"
                                      type="button"
                                      class="button button--rectangle button--transparent"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--show--input"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--show--button"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--hide--button"]',
                                          ).hidden = false;
                                        };
                                      `}"
                                    >
                                      Show QR code
                                    </button>
                                    <button
                                      key="invitationLinkToken--QRCode--hide--button"
                                      type="button"
                                      hidden
                                      class="button button--rectangle button--transparent"
                                      javascript="${javascript`
                                        this.onclick = () => {
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--show--input"]',
                                          ).hidden = true;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--show--button"]',
                                          ).hidden = false;
                                          this.closest(
                                            '[key~="invitationLink"]',
                                          ).querySelector(
                                            '[key~="invitationLinkToken--QRCode--hide--button"]',
                                          ).hidden = true;
                                        };
                                      `}"
                                    >
                                      Hide QR code
                                    </button>
                                    <div>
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
                                        Renew
                                      </button>
                                      <div
                                        type="form popover"
                                        method="POST"
                                        action="/courses/${request.state.course!
                                          .publicId}/settings/invitation-links/renew"
                                        css="${css`
                                          display: flex;
                                          flex-direction: column;
                                          gap: var(--size--0-5rem);
                                        `}"
                                      >
                                        <input
                                          type="hidden"
                                          name="renewInvitationLinkCourseParticipationRoleStudentsToken"
                                          value="true"
                                        />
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
                                              var(--color--red--5),
                                              var(--color--red--5)
                                            );
                                          `}"
                                        >
                                          <i
                                            class="bi bi-exclamation-triangle-fill"
                                          ></i
                                          > The existing invitation link will
                                          become invalid and a new invitation
                                          link will be created. Only renew the
                                          invitation link if it has been
                                          distributed to people who shouldn’t
                                          have access to it.
                                        </div>
                                        <div>
                                          <button
                                            type="submit"
                                            class="button button--rectangle button--red"
                                            css="${css`
                                              font-size: var(
                                                --font-size--0-75rem
                                              );
                                              line-height: var(
                                                --font-size--0-75rem--line-height
                                              );
                                            `}"
                                          >
                                            Renew invitation link
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <div
                                    key="invitationLinkToken--QRCode--show--input"
                                    hidden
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
                                        await QRCode.toString(
                                          `https://${
                                            application.userConfiguration
                                              .hostname
                                          }/courses/${
                                            request.state.course!.publicId
                                          }/invitations/${
                                            invitationLinkCourseParticipationRoleStudentsToken
                                          }`,
                                          { type: "svg", margin: 0 },
                                        )
                                      )
                                        .replace("#000000", "currentColor")
                                        .replace("#ffffff", "transparent")}
                                    </div>
                                  </div>
                                </div>
                              `;
                            })()}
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
                                Update invitation links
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
                            Send invitation emails
                          </summary>
                          <div
                            type="form"
                            method="POST"
                            action="/courses/${request.state.course
                              .publicId}/settings/invitation-emails"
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
                                  name="courseParticipationRole"
                                  value="courseParticipationRoleInstructor"
                                  class="input--radio"
                                />  Instructors
                              </label>
                              <label
                                class="button button--rectangle button--transparent"
                              >
                                <input
                                  type="radio"
                                  name="courseParticipationRole"
                                  value="courseParticipationRoleStudent"
                                  checked
                                  class="input--radio"
                                />  Students
                              </label>
                            </form>
                            <textarea
                              name="coursePendingInvitationEmails"
                              placeholder="${`"Scott Smith" <scott@courselore.org>, Leandro Facchinetti <leandro@courselore.org>, ali@courselore.org, ...`}"
                              required
                              maxlength="50000"
                              class="input--text"
                              css="${css`
                                font-family:
                                  "Roboto Mono Variable",
                                  var(--font-family--monospace);
                                height: var(--size--12rem);
                              `}"
                              javascript="${javascript`
                                this.onvalidate = () => {
                                  const addresses =
                                    emailAddresses.parseAddressList(
                                      this.value.replaceAll(/\\n+/g, " , "),
                                    );
                                  if (
                                    addresses === null ||
                                    addresses.length === 0 ||
                                    addresses.some(
                                      (address) =>
                                        address.type !== "mailbox" ||
                                        address.address.match(
                                          utilities.emailRegExp,
                                        ) === null,
                                    )
                                  )
                                    throw new radicallyStraightforward.ValidationError(
                                      "Invalid email list",
                                    );
                                };
                              `}"
                            ></textarea>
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
                                Send invitation emails
                              </button>
                            </div>
                          </div>
                        </details>
                        $${(() => {
                          const coursePendingInvitationEmails =
                            application.database.all<{
                              publicId: string;
                              tokenTokenHash: string;
                              email: string;
                              courseParticipationRole:
                                | "courseParticipationRoleInstructor"
                                | "courseParticipationRoleStudent";
                            }>(sql`
                              select
                                "publicId",
                                "tokenTokenHash",
                                "email",
                                "courseParticipationRole"
                              from
                                "coursePendingInvitationEmails"
                              where
                                "course" = ${request.state.course.id}
                              order by
                                "id" desc;
                            `);
                          return 0 < coursePendingInvitationEmails.length
                            ? html`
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
                                    Pending invitation emails
                                  </summary>
                                  <div
                                    type="form"
                                    method="PATCH"
                                    action="/courses/${request.state.course
                                      .publicId}/settings/invitation-emails"
                                    css="${css`
                                      padding: var(--size--0-5rem)
                                        var(--size--0rem);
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
                                      this.morph = false;
                                      this.onsubmit = () => {
                                        delete this.morph;
                                      };
                                    `}"
                                  >
                                    $${coursePendingInvitationEmails.map(
                                      (coursePendingInvitationEmail) => html`
                                        <div
                                          key="coursePendingInvitationEmail ${coursePendingInvitationEmail.publicId}"
                                          css="${css`
                                            display: flex;
                                            flex-direction: column;
                                            gap: var(--size--0-25rem);
                                          `}"
                                        >
                                          <input
                                            type="hidden"
                                            name="coursePendingInvitationEmailsPublicIds[]"
                                            value="${coursePendingInvitationEmail.publicId}"
                                          />
                                          <div
                                            css="${css`
                                              font-family:
                                                "Roboto Mono Variable",
                                                var(--font-family--monospace);
                                            `}"
                                          >
                                            ${coursePendingInvitationEmail.email}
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
                                                radicallyStraightforward.popover(
                                                  {
                                                    element: this,
                                                    trigger: "click",
                                                  },
                                                );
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
                                                  name="coursePendingInvitationEmails[${coursePendingInvitationEmail.publicId}].courseParticipationRole"
                                                  value="courseParticipationRoleInstructor"
                                                  required
                                                  $${coursePendingInvitationEmail.courseParticipationRole ===
                                                  "courseParticipationRoleInstructor"
                                                    ? html`checked`
                                                    : html``}
                                                  hidden
                                                /><span
                                                  css="${css`
                                                    :not(:checked) + & {
                                                      display: none;
                                                    }
                                                  `}"
                                                  >Instructor</span
                                                ><input
                                                  type="radio"
                                                  name="coursePendingInvitationEmails[${coursePendingInvitationEmail.publicId}].courseParticipationRole"
                                                  value="courseParticipationRoleStudent"
                                                  required
                                                  $${coursePendingInvitationEmail.courseParticipationRole ===
                                                  "courseParticipationRoleStudent"
                                                    ? html`checked`
                                                    : html``}
                                                  hidden
                                                /><span
                                                  css="${css`
                                                    :not(:checked) + & {
                                                      display: none;
                                                    }
                                                  `}"
                                                  >Student</span
                                                > <i
                                                  class="bi bi-chevron-down"
                                                ></i>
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
                                                    this.closest(
                                                      '[key~="coursePendingInvitationEmail"]',
                                                    )
                                                      .querySelector(
                                                        ${`[name="coursePendingInvitationEmails[${coursePendingInvitationEmail.publicId}].courseParticipationRole"][value="courseParticipationRoleInstructor"]`},
                                                      )
                                                      .click();
                                                  };
                                                `}"
                                              >
                                                Instructor
                                              </button>
                                              <button
                                                type="button"
                                                class="button button--rectangle button--transparent button--dropdown-menu"
                                                javascript="${javascript`
                                                  this.onclick = () => {
                                                    this.closest(
                                                      '[key~="coursePendingInvitationEmail"]',
                                                    )
                                                      .querySelector(
                                                        ${`[name="coursePendingInvitationEmails[${coursePendingInvitationEmail.publicId}].courseParticipationRole"][value="courseParticipationRoleStudent"]`},
                                                      )
                                                      .click();
                                                  };
                                                `}"
                                              >
                                                Student
                                              </button>
                                            </div>
                                            <button
                                              type="button"
                                              class="button button--rectangle button--transparent"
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
                                                            name="coursePendingInvitationEmailsPublicIdsToRemove[]"
                                                            value="${coursePendingInvitationEmail.publicId}"
                                                            javascript="${javascript`
                                                              this.isModified = true;
                                                            `}"
                                                          />
                                                        `},
                                                      ),
                                                    ),
                                                  );
                                                  this.closest(
                                                    '[key~="coursePendingInvitationEmail"]',
                                                  ).remove();
                                                };
                                              `}"
                                            >
                                              Remove
                                            </button>
                                          </div>
                                        </div>
                                      `,
                                    )}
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
                                        Update pending invitation emails
                                      </button>
                                    </div>
                                  </div>
                                </details>
                              `
                            : html``;
                        })()}
                      </div>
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
                        $${request.state.course.ltiPlatformId !== null
                          ? html`
                              <div
                                css="${css`
                                  font-size: var(--font-size--0-75rem);
                                  line-height: var(
                                    --font-size--0-75rem--line-height
                                  );
                                  display: flex;
                                  align-items: baseline;
                                  flex-wrap: wrap;
                                  column-gap: var(--size--1rem);
                                  row-gap: var(--size--0-5rem);
                                `}"
                              >
                                <div
                                  type="form"
                                  method="POST"
                                  action="/courses/${request.state.course
                                    .publicId}/settings/participations/lti/sync"
                                  javascript="${javascript`
                                    this.onsubmit = () => {
                                      delete this.closest(
                                        '[key~="courseParticipations"]',
                                      ).querySelector(
                                        '[key~="courseParticipations--update"]',
                                      ).morph;
                                      delete this.closest(
                                        '[key~="courseParticipations"]',
                                      ).querySelector(
                                        '[key~="courseParticipations--update"]',
                                      ).isModified;
                                    };
                                  `}"
                                >
                                  <button
                                    type="submit"
                                    class="button button--rectangle button--blue"
                                  >
                                    Sync with Learning Management System (LMS)
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  class="button button--rectangle button--red"
                                  javascript="${javascript`
                                    radicallyStraightforward.popover({
                                      element: this,
                                      trigger: "click",
                                      remainOpenWhileFocused: true,
                                    });
                                  `}"
                                >
                                  Disconnect from LMS
                                </button>
                                <div
                                  type="form popover"
                                  method="DELETE"
                                  action="/courses/${request.state.course
                                    .publicId}/settings/participations/lti"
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
                                    > Once you disconnect the Courselore course
                                    from the LMS course, students following the
                                    resource link from the LMS to Courselore
                                    will see an error message.
                                  </div>
                                  <div>
                                    <button
                                      type="submit"
                                      class="button button--rectangle button--red"
                                      css="${css`
                                        font-size: var(--font-size--0-75rem);
                                        line-height: var(
                                          --font-size--0-75rem--line-height
                                        );
                                      `}"
                                    >
                                      Disconnect from LMS
                                    </button>
                                  </div>
                                </div>
                              </div>
                              $${(() => {
                                const courseParticipations =
                                  application.database.all<{
                                    id: number;
                                    publicId: string;
                                    user: number;
                                    courseParticipationRole:
                                      | "courseParticipationRoleInstructor"
                                      | "courseParticipationRoleStudent";
                                  }>(sql`
                                    select
                                      "courseParticipations"."id" as "id",
                                      "courseParticipations"."publicId" as "publicId",
                                      "courseParticipations"."user" as "user",
                                      "courseParticipations"."courseParticipationRole" as "courseParticipationRole"
                                    from
                                      "courseParticipations"
                                      join "users" on "courseParticipations"."user" = "users"."id"
                                    where
                                      "courseParticipations"."course" = ${request
                                        .state.course.id}
                                      and "courseParticipations"."ltiState" = 'ltiStateMissingInLMS'
                                    order by
                                      "courseParticipations"."courseParticipationRole" = 'courseParticipationRoleInstructor' desc,
                                      "users"."name" asc;
                                  `);
                                return 0 < courseParticipations.length
                                  ? html`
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
                                        > The following course participants are
                                        missing in the LMS
                                      </div>
                                      <div
                                        type="form"
                                        method="PATCH"
                                        action="/courses/${request.state.course
                                          .publicId}/settings/participations/lti/sync/missing"
                                        css="${css`
                                          display: flex;
                                          flex-direction: column;
                                          gap: var(--size--1rem);
                                        `}"
                                        javascript="${javascript`
                                          this.onsubmit = () => {
                                            delete this.closest(
                                              '[key~="courseParticipations"]',
                                            ).querySelector(
                                              '[key~="courseParticipations--update"]',
                                            ).morph;
                                            delete this.closest(
                                              '[key~="courseParticipations"]',
                                            ).querySelector(
                                              '[key~="courseParticipations--update"]',
                                            ).isModified;
                                          };
                                        `}"
                                      >
                                        $${courseParticipations.map(
                                          (courseParticipation) => {
                                            const user =
                                              application.database.get<{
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
                                              }>(sql`
                                                select
                                                  "id",
                                                  "publicId",
                                                  "name",
                                                  "email",
                                                  "avatarColor",
                                                  "avatarImage"
                                                from
                                                  "users"
                                                where
                                                  "id" = ${courseParticipation.user};
                                              `);
                                            if (user === undefined)
                                              throw new Error();
                                            return html`
                                              <div
                                                key="courseParticipation ${courseParticipation.publicId}"
                                                css="${css`
                                                  display: flex;
                                                  align-items: center;
                                                  gap: var(--size--0-75rem);
                                                `}"
                                              >
                                                <input
                                                  type="hidden"
                                                  name="courseParticipationsPublicIds[]"
                                                  value="${courseParticipation.publicId}"
                                                />
                                                <div>
                                                  $${application.partials.userAvatar(
                                                    {
                                                      user,
                                                      size: 9,
                                                    },
                                                  )}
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
                                                        font-weight: var(
                                                          --font-weight--500
                                                        );
                                                      `}"
                                                      >${user.name}</span
                                                    >  <span
                                                      css="${css`
                                                        font-family:
                                                          "Roboto Mono Variable",
                                                          var(
                                                            --font-family--monospace
                                                          );
                                                        font-size: var(
                                                          --font-size--0-75rem
                                                        );
                                                        line-height: var(
                                                          --font-size--0-75rem--line-height
                                                        );
                                                        color: light-dark(
                                                          var(
                                                            --color--slate--4
                                                          ),
                                                          var(--color--slate--6)
                                                        );
                                                      `}"
                                                      >${`<${user.email}>`}</span
                                                    >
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
                                                      display: flex;
                                                      align-items: baseline;
                                                      flex-wrap: wrap;
                                                      column-gap: var(
                                                        --size--1rem
                                                      );
                                                      row-gap: var(
                                                        --size--0-5rem
                                                      );
                                                    `}"
                                                  >
                                                    <span>
                                                      <span
                                                        css="${css`
                                                          color: light-dark(
                                                            var(
                                                              --color--slate--5
                                                            ),
                                                            var(
                                                              --color--slate--5
                                                            )
                                                          );
                                                        `}"
                                                        >Role:</span
                                                      >  $${courseParticipation.courseParticipationRole ===
                                                      "courseParticipationRoleInstructor"
                                                        ? html`Instructor`
                                                        : html`Student`}
                                                    </span>
                                                    <label
                                                      class="button button--rectangle button--transparent"
                                                      css="${css`
                                                        color: light-dark(
                                                          var(
                                                            --color--green--5
                                                          ),
                                                          var(--color--green--5)
                                                        );
                                                      `}"
                                                    >
                                                      <input
                                                        type="radio"
                                                        name="courseParticipations[${courseParticipation.publicId}].action"
                                                        value="keep"
                                                        required
                                                        class="input--radio"
                                                      />  Keep
                                                    </label>
                                                    <label
                                                      class="button button--rectangle button--transparent"
                                                      css="${css`
                                                        color: light-dark(
                                                          var(--color--red--5),
                                                          var(--color--red--5)
                                                        );
                                                      `}"
                                                    >
                                                      <input
                                                        type="radio"
                                                        name="courseParticipations[${courseParticipation.publicId}].action"
                                                        value="remove"
                                                        required
                                                        class="input--radio"
                                                      />  Remove
                                                    </label>
                                                  </div>
                                                </div>
                                              </div>
                                            `;
                                          },
                                        )}
                                        <div
                                          css="${css`
                                            font-size: var(
                                              --font-size--0-75rem
                                            );
                                            line-height: var(
                                              --font-size--0-75rem--line-height
                                            );
                                          `}"
                                        >
                                          <button
                                            type="button"
                                            class="button button--rectangle button--blue"
                                            javascript="${javascript`
                                              radicallyStraightforward.popover({
                                                element: this,
                                                trigger: "click",
                                              });
                                            `}"
                                          >
                                            Update course participants missing
                                            in LMS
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
                                                  var(--color--red--5),
                                                  var(--color--red--5)
                                                );
                                              `}"
                                            >
                                              <i
                                                class="bi bi-exclamation-triangle-fill"
                                              ></i
                                              > The participants that you remove
                                              from the course may only
                                              participate again with an
                                              invitation.
                                            </div>
                                            <div>
                                              <button
                                                type="submit"
                                                class="button button--rectangle button--red"
                                                css="${css`
                                                  font-size: var(
                                                    --font-size--0-75rem
                                                  );
                                                  line-height: var(
                                                    --font-size--0-75rem--line-height
                                                  );
                                                `}"
                                              >
                                                Update course participants
                                                missing in LMS
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                      <hr class="separator" />
                                    `
                                  : html``;
                              })()}
                            `
                          : html``}
                        <div
                          key="courseParticipations--update"
                          type="form"
                          method="PATCH"
                          action="/courses/${request.state.course
                            .publicId}/settings/participations"
                          css="${css`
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
                            const courseParticipations =
                              application.database.all<{
                                id: number;
                                publicId: string;
                                user: number;
                                courseParticipationRole:
                                  | "courseParticipationRoleInstructor"
                                  | "courseParticipationRoleStudent";
                              }>(sql`
                                select
                                  "courseParticipations"."id" as "id",
                                  "courseParticipations"."publicId" as "publicId",
                                  "courseParticipations"."user" as "user",
                                  "courseParticipations"."courseParticipationRole" as "courseParticipationRole"
                                from
                                  "courseParticipations"
                                  join "users" on "courseParticipations"."user" = "users"."id"
                                where
                                  "courseParticipations"."course" = ${request
                                    .state.course.id}
                                order by
                                  "courseParticipations"."courseParticipationRole" = 'courseParticipationRoleInstructor' desc,
                                  "users"."name" asc;
                              `);
                            const courseParticipationsCourseParticipationRoleInstructors =
                              courseParticipations.filter(
                                (courseParticipation) =>
                                  courseParticipation.courseParticipationRole ===
                                  "courseParticipationRoleInstructor",
                              );
                            const courseParticipationsCourseParticipationRoleStudents =
                              courseParticipations.filter(
                                (courseParticipation) =>
                                  courseParticipation.courseParticipationRole ===
                                  "courseParticipationRoleStudent",
                              );
                            return html`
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
                                ${String(courseParticipations.length)} course
                                participant${courseParticipations.length === 1
                                  ? ""
                                  : "s"} /
                                ${String(
                                  courseParticipationsCourseParticipationRoleInstructors.length,
                                )}
                                instructor${courseParticipationsCourseParticipationRoleInstructors.length ===
                                1
                                  ? ""
                                  : "s"} ·
                                ${String(
                                  courseParticipationsCourseParticipationRoleStudents.length,
                                )}
                                student${courseParticipationsCourseParticipationRoleStudents.length ===
                                1
                                  ? ""
                                  : "s"} /
                                ${String(
                                  courseParticipations.filter(
                                    (courseParticipation) =>
                                      application.database.get(sql`
                                        select
                                          true
                                        from
                                          "userSessions"
                                        where
                                          "user" = ${courseParticipation.user}
                                          and
                                          ${Temporal.Now.instant()
                                            .subtract({ minutes: 6 })
                                            .toString()} < "lastUsedAt";
                                      `) !== undefined,
                                  ).length,
                                )}
                                online
                              </div>
                              $${courseParticipations.map(
                                (courseParticipation) => {
                                  const user = application.database.get<{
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
                                  }>(sql`
                                    select
                                      "id",
                                      "publicId",
                                      "name",
                                      "email",
                                      "avatarColor",
                                      "avatarImage"
                                    from
                                      "users"
                                    where
                                      "id" = ${courseParticipation.user};
                                  `);
                                  if (user === undefined) throw new Error();
                                  return html`
                                    <div
                                      key="courseParticipation ${courseParticipation.publicId}"
                                      css="${css`
                                        display: flex;
                                        align-items: center;
                                        gap: var(--size--0-75rem);
                                      `}"
                                    >
                                      <input
                                        type="hidden"
                                        name="courseParticipationsPublicIds[]"
                                        value="${courseParticipation.publicId}"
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
                                              font-weight: var(
                                                --font-weight--500
                                              );
                                            `}"
                                            >${user.name}</span
                                          >  <span
                                            css="${css`
                                              font-family:
                                                "Roboto Mono Variable",
                                                var(--font-family--monospace);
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
                                            >${`<${user.email}>`}</span
                                          >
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
                                                name="courseParticipations[${courseParticipation.publicId}].courseParticipationRole"
                                                value="courseParticipationRoleInstructor"
                                                required
                                                $${courseParticipation.courseParticipationRole ===
                                                "courseParticipationRoleInstructor"
                                                  ? html`checked`
                                                  : html``}
                                                hidden
                                              /><span
                                                css="${css`
                                                  :not(:checked) + & {
                                                    display: none;
                                                  }
                                                `}"
                                                >Instructor</span
                                              ><input
                                                type="radio"
                                                name="courseParticipations[${courseParticipation.publicId}].courseParticipationRole"
                                                value="courseParticipationRoleStudent"
                                                required
                                                $${courseParticipation.courseParticipationRole ===
                                                "courseParticipationRoleStudent"
                                                  ? html`checked`
                                                  : html``}
                                                hidden
                                              /><span
                                                css="${css`
                                                  :not(:checked) + & {
                                                    display: none;
                                                  }
                                                `}"
                                                >Student</span
                                              > <i
                                                class="bi bi-chevron-down"
                                              ></i>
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
                                                  this.closest(
                                                    '[key~="courseParticipation"]',
                                                  )
                                                    .querySelector(
                                                      ${`[name="courseParticipations[${courseParticipation.publicId}].courseParticipationRole"][value="courseParticipationRoleInstructor"]`},
                                                    )
                                                    .click();
                                                };
                                              `}"
                                            >
                                              Instructor
                                            </button>
                                            <button
                                              type="button"
                                              class="button button--rectangle button--transparent button--dropdown-menu"
                                              javascript="${javascript`
                                                this.onclick = () => {
                                                  this.closest(
                                                    '[key~="courseParticipation"]',
                                                  )
                                                    .querySelector(
                                                      ${`[name="courseParticipations[${courseParticipation.publicId}].courseParticipationRole"][value="courseParticipationRoleStudent"]`},
                                                    )
                                                    .click();
                                                };
                                              `}"
                                            >
                                              Student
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
                                                  var(--color--red--5),
                                                  var(--color--red--5)
                                                );
                                              `}"
                                            >
                                              <i
                                                class="bi bi-exclamation-triangle-fill"
                                              ></i
                                              > Once you remove this course
                                              participant from the course, they
                                              may only participate again with an
                                              invitation.
                                            </div>
                                            <div>
                                              <button
                                                type="button"
                                                class="button button--rectangle button--red"
                                                css="${css`
                                                  font-size: var(
                                                    --font-size--0-75rem
                                                  );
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
                                                              name="courseParticipationsPublicIdsToRemove[]"
                                                              value="${courseParticipation.publicId}"
                                                              javascript="${javascript`
                                                                this.isModified = true;
                                                              `}"
                                                            />
                                                          `},
                                                        ),
                                                      ),
                                                    );
                                                    this.closest(
                                                      '[key~="courseParticipation"]',
                                                    ).remove();
                                                  };
                                                `}"
                                              >
                                                Remove course participant
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  `;
                                },
                              )}
                            `;
                          })()}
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
                              Update course participants
                            </button>
                          </div>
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
                        Forum
                      </summary>
                      <div
                        type="form"
                        method="PATCH"
                        action="/courses/${request.state.course
                          .publicId}/settings/conversation-tags"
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
                          this.morph = false;
                          this.onsubmit = () => {
                            delete this.morph;
                            for (const element of radicallyStraightforward.children(
                              this,
                            ))
                              delete element.isModified;
                          };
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
                            Conversation tags
                          </div>
                          <label
                            class="button button--rectangle button--transparent"
                          >
                            <input
                              type="checkbox"
                              name="courseForumConversationRequiresTagging"
                              $${Boolean(
                                request.state.course
                                  .courseForumConversationRequiresTagging,
                              )
                                ? html`checked`
                                : html``}
                              class="input--checkbox"
                            />  Tags are required when creating a conversation
                          </label>
                        </div>
                        $${(() => {
                          const courseForumConversationsTagPartial = (
                            courseForumConversationsTag?: (typeof request.state.courseForumConversationsTags)[number],
                          ): HTML => html`<div
                            key="courseForumConversationsTag ${courseForumConversationsTag?.publicId ??
                            ""}"
                            css="${css`
                              display: flex;
                              align-items: center;
                              gap: var(--size--0-75rem);
                            `}"
                            javascript="${javascript`
                              if (${courseForumConversationsTag === undefined})
                                this.isModified = true;
                            `}"
                          >
                            <input
                              type="hidden"
                              name="courseForumConversationsTagsPublicIds[]"
                              $${courseForumConversationsTag !== undefined
                                ? html`
                                    value="${courseForumConversationsTag.publicId}"
                                  `
                                : html`
                                    javascript="${javascript`
                                      this.setAttribute(
                                        "value",
                                        utilities.randomString(),
                                      );
                                    `}"
                                  `}
                            />
                            <div
                              css="${css`
                                color: light-dark(
                                  var(--color--slate--4),
                                  var(--color--slate--6)
                                );
                                display: flex;
                                flex-direction: column;
                                gap: var(--size--0-25rem);
                              `}"
                            >
                              <div>
                                <button
                                  type="button"
                                  class="button button--square button--icon button--transparent"
                                  javascript="${javascript`
                                    this.onclick = () => {
                                      const element = this.closest(
                                        '[key~="courseForumConversationsTag"]',
                                      );
                                      const previousElement =
                                        element.previousElementSibling;
                                      if (previousElement !== null) {
                                        this.isModified = true;
                                        previousElement.insertAdjacentElement(
                                          "beforebegin",
                                          element,
                                        );
                                      }
                                    };
                                  `}"
                                >
                                  <i class="bi bi-caret-up-fill"></i>
                                </button>
                              </div>
                              <div>
                                <button
                                  type="button"
                                  class="button button--square button--icon button--transparent"
                                  javascript="${javascript`
                                    this.onclick = () => {
                                      const element = this.closest(
                                        '[key~="courseForumConversationsTag"]',
                                      );
                                      const nextElement =
                                        element.nextElementSibling;
                                      if (nextElement !== null) {
                                        this.isModified = true;
                                        nextElement.insertAdjacentElement(
                                          "afterend",
                                          element,
                                        );
                                      }
                                    };
                                  `}"
                                >
                                  <i class="bi bi-caret-down-fill"></i>
                                </button>
                              </div>
                            </div>
                            <div
                              css="${css`
                                flex: 1;
                                display: flex;
                                flex-direction: column;
                                gap: var(--size--0-5rem);
                              `}"
                            >
                              <input
                                type="text"
                                name="courseForumConversationsTags[${courseForumConversationsTag?.publicId ??
                                "{tag}"}].name"
                                value="${courseForumConversationsTag?.name ??
                                ""}"
                                required
                                maxlength="2000"
                                class="input--text"
                                css="${css` flex: 1; `}"
                                $${courseForumConversationsTag === undefined
                                  ? html`
                                      javascript="${javascript`
                                        this.setAttribute(
                                          "name",
                                          this.getAttribute("name").replace(
                                            "{tag}",
                                            this.closest(
                                              '[key~="courseForumConversationsTag"]',
                                            )
                                              .querySelector(
                                                '[name="courseForumConversationsTagsPublicIds[]"]',
                                              )
                                              .getAttribute("value"),
                                          ),
                                        );
                                      `}"
                                    `
                                  : html``}
                              />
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
                                <label
                                  class="button button--rectangle button--transparent"
                                >
                                  <input
                                    type="checkbox"
                                    name="courseForumConversationsTags[${courseForumConversationsTag?.publicId ??
                                    "{tag}"}].privateToCourseParticipationRoleInstructors"
                                    $${Boolean(
                                      courseForumConversationsTag?.privateToCourseParticipationRoleInstructors ??
                                      false,
                                    )
                                      ? html`checked`
                                      : html``}
                                    class="input--checkbox"
                                    $${courseForumConversationsTag === undefined
                                      ? html`
                                          javascript="${javascript`
                                            this.setAttribute(
                                              "name",
                                              this.getAttribute("name").replace(
                                                "{tag}",
                                                this.closest(
                                                  '[key~="courseForumConversationsTag"]',
                                                )
                                                  .querySelector(
                                                    '[name="courseForumConversationsTagsPublicIds[]"]',
                                                  )
                                                  .getAttribute("value"),
                                              ),
                                            );
                                          `}"
                                        `
                                      : html``}
                                  />  Private to instructors
                                </label>
                                <button
                                  type="button"
                                  class="button button--rectangle button--transparent"
                                  javascript="${javascript`
                                    if (
                                      ${courseForumConversationsTag !==
                                        undefined &&
                                      application.database.get(sql`
                                        select
                                          true
                                        from
                                          "courseForumConversationTaggings"
                                          join "courseForumConversations" on "courseForumConversationTaggings"."courseForumConversation" = "courseForumConversations"."id"
                                          and "courseForumConversations"."course" = ${request
                                            .state.course!.id}
                                        where
                                          "courseForumConversationTaggings"."courseForumConversationsTag" = ${courseForumConversationsTag.id};
                                      `) !== undefined}
                                    )
                                      radicallyStraightforward.popover({
                                        element: this,
                                        trigger: "click",
                                      });
                                    else
                                      this.onclick = () => {
                                        this.nextElementSibling
                                          .querySelector("button")
                                          .click();
                                      };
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
                                    > The tag will be removed from the
                                    conversations that use it, but the
                                    conversations themselves will be preserved.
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
                                          if (
                                            ${courseForumConversationsTag !==
                                            undefined}
                                          )
                                            radicallyStraightforward.execute(
                                              this.closest(
                                                '[type~="form"]',
                                              ).insertAdjacentElement(
                                                "beforeend",
                                                radicallyStraightforward.stringToElement(
                                                  html\`
                                                    <input
                                                      type="hidden"
                                                      name="courseForumConversationsTagsPublicIdsToRemove[]"
                                                      value="\${this.closest(
                                                        '[key~="courseForumConversationsTag"]',
                                                      )
                                                        .querySelector(
                                                          '[name="courseForumConversationsTagsPublicIds[]"]',
                                                        )
                                                        .getAttribute("value")}"
                                                      javascript="\${${javascript`
                                                        this.isModified = true;
                                                      `}}"
                                                    />
                                                  \`,
                                                ),
                                              ),
                                            );
                                          this.closest(
                                            '[key~="courseForumConversationsTag"]',
                                          ).remove();
                                        };
                                      `}"
                                    >
                                      Remove tag
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>`;
                          return html`
                            <!-- prettier-ignore -->
                            <div
                              key="courseForumConversationsTags"
                              css="${css`
                                display: flex;
                                flex-direction: column;
                                gap: var(--size--1rem);

                                &:empty {
                                  display: none;
                                }
                              `}"
                            >$${request.state.courseForumConversationsTags.map(
                              (courseForumConversationsTag) =>
                                courseForumConversationsTagPartial(
                                  courseForumConversationsTag,
                                ),
                            )}</div>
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
                                    radicallyStraightforward.execute(
                                      this.closest('[type~="form"]')
                                        .querySelector(
                                          '[key~="courseForumConversationsTags"]',
                                        )
                                        .insertAdjacentElement(
                                          "beforeend",
                                          radicallyStraightforward.stringToElement(
                                            ${courseForumConversationsTagPartial()},
                                          ),
                                        ),
                                    );
                                  };
                                `}"
                              >
                                Add tag
                              </button>
                            </div>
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
                            Update conversation tags
                          </button>
                        </div>
                      </div>
                    </details>
                    <details
                      $${request.search.section === "courseAISources"
                        ? html`open`
                        : html``}
                    >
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
                        Course AI
                      </summary>
                      <div
                        css="${css`
                          display: flex;
                          flex-direction: column;
                          gap: var(--size--0-5rem);
                        `}"
                      >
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
                            method="PATCH"
                            action="/courses/${request.state.course
                              .publicId}/settings/course-ai"
                            css="${css`
                              display: flex;
                              flex-direction: column;
                              gap: var(--size--1rem);
                            `}"
                          >
                            <label
                              class="button button--rectangle button--transparent"
                            >
                              <input
                                type="checkbox"
                                name="courseAIEnabled"
                                $${Boolean(request.state.course.courseAIEnabled)
                                  ? html`checked`
                                  : html``}
                                class="input--checkbox"
                              />  Enable Course AI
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
                                Update Course AI
                              </button>
                            </div>
                          </div>
                        </div>
                        $${Boolean(request.state.course.courseAIEnabled)
                          ? html`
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
                                  Course AI provider
                                </summary>
                                <div
                                  type="form"
                                  method="PATCH"
                                  action="/courses/${request.state.course
                                    .publicId}/settings/course-ai-provider"
                                  css="${css`
                                    padding: var(--size--0-5rem)
                                      var(--size--0rem);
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
                                      this.querySelector(
                                        '[name="courseAIProviderAPIKey"]',
                                      ).value = "";
                                    };
                                  `}"
                                >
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
                                    Bring your own LLM API key for all course
                                    participants.
                                  </div>
                                  <label
                                    class="button button--rectangle button--transparent"
                                  >
                                    <input
                                      type="checkbox"
                                      name="courseAIProviderEnabled"
                                      $${typeof request.state.course
                                        .courseAIProviderType === "string"
                                        ? html`checked`
                                        : html``}
                                      class="input--checkbox"
                                      javascript="${javascript`
                                        this.oninput = () => {
                                          if (this.checked) {
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[key~="courseAIProviderType"]',
                                              )
                                              .removeAttribute("disabled");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[key~="courseAIProviderType"]',
                                              )
                                              .removeAttribute("hidden");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[name="courseAIProviderAPIKey"]',
                                              )
                                              .closest("label")
                                              .removeAttribute("disabled");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[name="courseAIProviderAPIKey"]',
                                              )
                                              .closest("label")
                                              .removeAttribute("hidden");
                                            if (
                                              this.closest(
                                                '[type="form"]',
                                              ).querySelector(
                                                '[name="courseAIProviderType"]:checked',
                                              ).value === "openAICompatible"
                                            ) {
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .removeAttribute("disabled");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .removeAttribute("hidden");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .removeAttribute("disabled");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .removeAttribute("hidden");
                                            }
                                          } else {
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[key~="courseAIProviderType"]',
                                              )
                                              .setAttribute("disabled", "");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[key~="courseAIProviderType"]',
                                              )
                                              .setAttribute("hidden", "");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[name="courseAIProviderAPIKey"]',
                                              )
                                              .closest("label")
                                              .setAttribute("disabled", "");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[name="courseAIProviderAPIKey"]',
                                              )
                                              .closest("label")
                                              .setAttribute("hidden", "");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[name="courseAIProviderBaseURL"]',
                                              )
                                              .closest("label")
                                              .setAttribute("disabled", "");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[name="courseAIProviderBaseURL"]',
                                              )
                                              .closest("label")
                                              .setAttribute("hidden", "");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[name="courseAIProviderModel"]',
                                              )
                                              .closest("label")
                                              .setAttribute("disabled", "");
                                            this.closest('[type="form"]')
                                              .querySelector(
                                                '[name="courseAIProviderModel"]',
                                              )
                                              .closest("label")
                                              .setAttribute("hidden", "");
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
                                    $${typeof request.state.course
                                      .courseAIProviderType !== "string"
                                      ? html`disabled hidden`
                                      : html``}
                                  >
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
                                          $${request.state.course
                                            .courseAIProviderType === null ||
                                          request.state.course
                                            .courseAIProviderType === "openAI"
                                            ? html`checked`
                                            : html``}
                                          required
                                          class="input--radio"
                                          javascript="${javascript`
                                            this.oninput = () => {
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .setAttribute("disabled", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .setAttribute("hidden", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .setAttribute("disabled", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .setAttribute("hidden", "");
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
                                          $${request.state.course
                                            .courseAIProviderType ===
                                          "anthropic"
                                            ? html`checked`
                                            : html``}
                                          required
                                          class="input--radio"
                                          javascript="${javascript`
                                            this.oninput = () => {
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .setAttribute("disabled", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .setAttribute("hidden", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .setAttribute("disabled", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .setAttribute("hidden", "");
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
                                          $${request.state.course
                                            .courseAIProviderType === "google"
                                            ? html`checked`
                                            : html``}
                                          required
                                          class="input--radio"
                                          javascript="${javascript`
                                            this.oninput = () => {
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .setAttribute("disabled", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .setAttribute("hidden", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .setAttribute("disabled", "");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .setAttribute("hidden", "");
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
                                          $${request.state.course
                                            .courseAIProviderType ===
                                          "openAICompatible"
                                            ? html`checked`
                                            : html``}
                                          required
                                          class="input--radio"
                                          javascript="${javascript`
                                            this.oninput = () => {
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .removeAttribute("disabled");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderBaseURL"]',
                                                )
                                                .closest("label")
                                                .removeAttribute("hidden");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .removeAttribute("disabled");
                                              this.closest('[type="form"]')
                                                .querySelector(
                                                  '[name="courseAIProviderModel"]',
                                                )
                                                .closest("label")
                                                .removeAttribute("hidden");
                                            };
                                          `}"
                                        />  OpenAI Compatible
                                      </label>
                                    </form>
                                  </div>
                                  <label
                                    $${typeof request.state.course
                                      .courseAIProviderType !== "string"
                                      ? html`disabled hidden`
                                      : html``}
                                  >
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
                                      API key
                                    </div>
                                    <div css="${css` display: flex; `}">
                                      <input
                                        type="password"
                                        name="courseAIProviderAPIKey"
                                        $${typeof request.state.course
                                          .courseAIProviderAPIKeyEncrypted !==
                                        "string"
                                          ? html`required`
                                          : /* prettier-ignore */ html`
                                                    placeholder="Leave blank to keep the current API key"
                                                  `}
                                        maxlength="2000"
                                        class="input--text"
                                        css="${css` flex: 1; `}"
                                      />
                                    </div>
                                  </label>
                                  <label
                                    $${typeof request.state.course
                                      .courseAIProviderBaseURL !== "string"
                                      ? html`disabled hidden`
                                      : html``}
                                  >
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
                                      Base URL
                                    </div>
                                    <div css="${css` display: flex; `}">
                                      <input
                                        type="text"
                                        inputmode="url"
                                        autocapitalize="off"
                                        autocorrect="off"
                                        spellcheck="false"
                                        name="courseAIProviderBaseURL"
                                        placeholder="https://api.example.com/v1"
                                        $${typeof request.state.course
                                          .courseAIProviderBaseURL === "string"
                                          ? html`value="${request.state.course
                                              .courseAIProviderBaseURL}"`
                                          : html``}
                                        maxlength="2000"
                                        required
                                        class="input--text"
                                        css="${css` flex: 1; `}"
                                        javascript="${javascript`
                                          this.onvalidate = () => {
                                            try {
                                              const url = new URL(this.value);
                                              if (
                                                url.protocol !== "https:" ||
                                                url.hostname === "localhost" ||
                                                url.hostname === "127.0.0.1"
                                              )
                                                throw new Error();
                                            } catch {
                                              throw new radicallyStraightforward.ValidationError(
                                                "Invalid URL.",
                                              );
                                            }
                                          };
                                        `}"
                                      />
                                    </div>
                                  </label>
                                  <label
                                    $${typeof request.state.course
                                      .courseAIProviderBaseURL !== "string"
                                      ? html`disabled hidden`
                                      : html``}
                                  >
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
                                      Model
                                    </div>
                                    <div css="${css` display: flex; `}">
                                      <input
                                        type="text"
                                        name="courseAIProviderModel"
                                        placeholder="meta-llama/Llama-3-70b-chat-hf"
                                        $${typeof request.state.course
                                          .courseAIProviderModel === "string"
                                          ? html`value="${request.state.course
                                              .courseAIProviderModel}"`
                                          : html``}
                                        maxlength="2000"
                                        required
                                        class="input--text"
                                        css="${css` flex: 1; `}"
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
                                      Update Course AI provider
                                    </button>
                                  </div>
                                </div>
                              </details>
                              <details
                                $${request.search.section === "courseAISources"
                                  ? html`open`
                                  : html``}
                              >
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
                                  Course AI sources
                                </summary>
                                <div
                                  type="form"
                                  method="PATCH"
                                  action="/courses/${request.state.course
                                    .publicId}/settings/course-ai-sources"
                                  enctype="multipart/form-data"
                                  css="${css`
                                    padding: var(--size--0-5rem)
                                      var(--size--0rem);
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
                                    this.morph = false;
                                    this.onsubmit = () => {
                                      delete this.morph;
                                      this.querySelector(
                                        '[name="courseAISourcesToAdd[]"]',
                                      ).value = "";
                                    };
                                  `}"
                                >
                                  <div
                                    css="${css`
                                      display: flex;
                                      flex-direction: column;
                                      gap: var(--size--0-5rem);
                                    `}"
                                  >
                                    <div
                                      key="courseAISources--toAdd"
                                      css="${css`
                                        &:empty {
                                          display: none;
                                        }
                                      `}"
                                    ></div>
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
                                        gap: var(--size--1rem);
                                      `}"
                                    >
                                      <label
                                        class="button button--rectangle button--transparent"
                                      >
                                        <input
                                          type="file"
                                          name="courseAISourcesToAdd[]"
                                          multiple
                                          hidden
                                          javascript="${javascript`
                                            this.oninput = () => {
                                              this.closest(
                                                '[type~="form"]',
                                              ).querySelector(
                                                '[key~="courseAISources--toAdd"]',
                                              ).innerHTML = html\`$\${[
                                                ...this.files,
                                              ].map(
                                                (file) => html\`<div>
                                                  \${file.name}
                                                </div>\`,
                                              )}\`;
                                            };
                                          `}"
                                        />
                                        Add
                                      </label>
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
                                            >Visibility:</span
                                          >  <input
                                            type="radio"
                                            name="courseAISourceVisibility"
                                            value="courseAISourceVisibilityVisibleByEveryone"
                                            required
                                            checked
                                            hidden
                                          /><span
                                            css="${css`
                                              :not(:checked) + & {
                                                display: none;
                                              }
                                            `}"
                                            >Visible by everyone</span
                                          ><input
                                            type="radio"
                                            name="courseAISourceVisibility"
                                            value="courseAISourceVisibilityUsedByCourseAIButNotVisible"
                                            required
                                            hidden
                                          /><span
                                            css="${css`
                                              :not(:checked) + & {
                                                display: none;
                                              }
                                            `}"
                                            >Used by Course AI, but not
                                            visible</span
                                          >
                                          <i class="bi bi-chevron-down"></i>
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
                                              this.closest('[type~="form"]')
                                                .querySelector(
                                                  '[name="courseAISourceVisibility"][value="courseAISourceVisibilityVisibleByEveryone"]',
                                                )
                                                .click();
                                            };
                                          `}"
                                        >
                                          Visible by everyone
                                        </button>
                                        <button
                                          type="button"
                                          class="button button--rectangle button--transparent button--dropdown-menu"
                                          javascript="${javascript`
                                            this.onclick = () => {
                                              this.closest('[type~="form"]')
                                                .querySelector(
                                                  '[name="courseAISourceVisibility"][value="courseAISourceVisibilityUsedByCourseAIButNotVisible"]',
                                                )
                                                .click();
                                            };
                                          `}"
                                        >
                                          Used by Course AI, but not visible
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                  <!-- prettier-ignore -->
                                  <div
                                    key="courseAISources"
                                    css="${css`
                                          display: flex;
                                          flex-direction: column;
                                          gap: var(--size--1rem);

                                          &:empty {
                                            display: none;
                                          }
                                        `}"
                                  >$${application.database
                                        .all<{
                                          publicId: string;
                                          file: string;
                                          courseAISourceVisibility:
                                            | "courseAISourceVisibilityVisibleByEveryone"
                                            | "courseAISourceVisibilityUsedByCourseAIButNotVisible";
                                        }>(sql`
                                          select
                                            "publicId",
                                            "file",
                                            "courseAISourceVisibility"
                                          from
                                            "courseAISources"
                                          where
                                            "course" = ${request.state.course!
                                              .id}
                                          order by
                                            "id" asc;
                                        `)
                                        .map(
                                          (courseAISource) => html`<div
                                            key="courseAISource ${courseAISource.publicId}"
                                            css="${css`
                                              display: flex;
                                              flex-direction: column;
                                              gap: var(--size--0-5rem);
                                            `}"
                                          >
                                            <input
                                              type="hidden"
                                              name="courseAISourcesPublicIds[]"
                                              value="${courseAISource.publicId}"
                                            />
                                            <div>
                                              <a
                                                href="${courseAISource.file}"
                                                target="_blank"
                                                class="button button--rectangle button--transparent"
                                                >${path.basename(
                                                  courseAISource.file,
                                                )}</a
                                              >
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
                                                  radicallyStraightforward.popover(
                                                    {
                                                      element: this,
                                                      trigger: "click",
                                                    },
                                                  );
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
                                                    >Visibility:</span
                                                  >  <input
                                                    type="radio"
                                                    name="courseAISources[${courseAISource.publicId}].courseAISourceVisibility"
                                                    value="courseAISourceVisibilityVisibleByEveryone"
                                                    required
                                                    $${courseAISource.courseAISourceVisibility ===
                                                    "courseAISourceVisibilityVisibleByEveryone"
                                                      ? html`checked`
                                                      : html``}
                                                    hidden
                                                  /><span
                                                    css="${css`
                                                      :not(:checked) + & {
                                                        display: none;
                                                      }
                                                    `}"
                                                    >Visible by everyone</span
                                                  ><input
                                                    type="radio"
                                                    name="courseAISources[${courseAISource.publicId}].courseAISourceVisibility"
                                                    value="courseAISourceVisibilityUsedByCourseAIButNotVisible"
                                                    required
                                                    $${courseAISource.courseAISourceVisibility ===
                                                    "courseAISourceVisibilityUsedByCourseAIButNotVisible"
                                                      ? html`checked`
                                                      : html``}
                                                    hidden
                                                  /><span
                                                    css="${css`
                                                      :not(:checked) + & {
                                                        display: none;
                                                      }
                                                    `}"
                                                    >Used by Course AI, but not
                                                    visible</span
                                                  >
                                                  <i
                                                    class="bi bi-chevron-down"
                                                  ></i>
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
                                                      this.closest(
                                                        '[key~="courseAISource"]',
                                                      )
                                                        .querySelector(
                                                          '[value="courseAISourceVisibilityVisibleByEveryone"]',
                                                        )
                                                        .click();
                                                    };
                                                  `}"
                                                >
                                                  Visible by everyone
                                                </button>
                                                <button
                                                  type="button"
                                                  class="button button--rectangle button--transparent button--dropdown-menu"
                                                  javascript="${javascript`
                                                    this.onclick = () => {
                                                      this.closest(
                                                        '[key~="courseAISource"]',
                                                      )
                                                        .querySelector(
                                                          '[value="courseAISourceVisibilityUsedByCourseAIButNotVisible"]',
                                                        )
                                                        .click();
                                                    };
                                                  `}"
                                                >
                                                  Used by Course AI, but not
                                                  visible
                                                </button>
                                              </div>
                                              <button
                                                type="button"
                                                class="button button--rectangle button--transparent"
                                                javascript="${javascript`
                                                  radicallyStraightforward.popover(
                                                    {
                                                      element: this,
                                                      trigger: "click",
                                                    },
                                                  );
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
                                                      var(--color--red--5),
                                                      var(--color--red--5)
                                                    );
                                                  `}"
                                                >
                                                  <i
                                                    class="bi bi-exclamation-triangle-fill"
                                                  ></i
                                                  > The source will no longer be
                                                  used by Course AI, but
                                                  existing answers that mention
                                                  it will continue to be able to
                                                  access it.
                                                </div>
                                                <div>
                                                  <button
                                                    type="button"
                                                    class="button button--rectangle button--red"
                                                    css="${css`
                                                      font-size: var(
                                                        --font-size--0-75rem
                                                      );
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
                                                              html\`
                                                                <input
                                                                  type="hidden"
                                                                  name="courseAISourcesToRemove[]"
                                                                  value="\${${courseAISource.publicId}}"
                                                                  javascript="\${${javascript`
                                                                    this.isModified = true;
                                                                  `}}"
                                                                />
                                                              \`,
                                                            ),
                                                          ),
                                                        );
                                                        this.closest(
                                                          '[key~="courseAISource"]',
                                                        ).remove();
                                                      };
                                                    `}"
                                                  >
                                                    Remove source
                                                  </button>
                                                </div>
                                              </div>
                                            </div>
                                          </div>`,
                                        )}</div>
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
                                      Update Course AI sources
                                    </button>
                                  </div>
                                </div>
                              </details>
                            `
                          : html``}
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
                        Permissions
                      </summary>
                      <div
                        type="form"
                        method="PATCH"
                        action="/courses/${request.state.course
                          .publicId}/settings/permissions"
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
                            gap: var(--size--0-25rem);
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
                                var(--color--slate--5),
                                var(--color--slate--5)
                              );
                            `}"
                          >
                            Anonymity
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
                                name="courseParticipationRoleStudentsAnonymityAllowed"
                                value="courseParticipationRoleStudentsAnonymityAllowedNone"
                                $${request.state.course
                                  .courseParticipationRoleStudentsAnonymityAllowed ===
                                "courseParticipationRoleStudentsAnonymityAllowedNone"
                                  ? html`checked`
                                  : html``}
                                class="input--radio"
                              />  Students may not send anonymous messages
                            </label>
                            <label
                              class="button button--rectangle button--transparent"
                            >
                              <input
                                type="radio"
                                name="courseParticipationRoleStudentsAnonymityAllowed"
                                value="courseParticipationRoleStudentsAnonymityAllowedCourseParticipationRoleStudents"
                                $${request.state.course
                                  .courseParticipationRoleStudentsAnonymityAllowed ===
                                "courseParticipationRoleStudentsAnonymityAllowedCourseParticipationRoleStudents"
                                  ? html`checked`
                                  : html``}
                                class="input--radio"
                              />  Students may send messages that are anonymous
                              to other students, but not anonymous to
                              instructors
                            </label>
                            <label
                              class="button button--rectangle button--transparent"
                            >
                              <input
                                type="radio"
                                name="courseParticipationRoleStudentsAnonymityAllowed"
                                value="courseParticipationRoleStudentsAnonymityAllowedEveryone"
                                $${request.state.course
                                  .courseParticipationRoleStudentsAnonymityAllowed ===
                                "courseParticipationRoleStudentsAnonymityAllowedEveryone"
                                  ? html`checked`
                                  : html``}
                                class="input--radio"
                              />  Students may send messages that are anonymous
                              to everyone, including instructors
                            </label>
                          </form>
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
                            Attachments
                          </div>
                          <div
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
                                type="checkbox"
                                name="courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages"
                                $${Boolean(
                                  request.state.course
                                    .courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages,
                                )
                                  ? html`checked`
                                  : html``}
                                class="input--checkbox"
                              />  Students may attach files or images to their
                              messages
                            </label>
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
                            Update permissions
                          </button>
                        </div>
                      </div>
                    </details>
                  `
                : html``}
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
                  Danger zone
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
                  $${request.state.courseParticipation
                    .courseParticipationRole ===
                  "courseParticipationRoleInstructor"
                    ? html`
                        <div
                          type="form"
                          method="PATCH"
                          action="/courses/${request.state.course
                            .publicId}/settings/course-state"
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
                              gap: var(--size--0-25rem);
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
                                  var(--color--slate--5),
                                  var(--color--slate--5)
                                );
                              `}"
                            >
                              Course state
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
                                  name="courseState"
                                  value="courseStateActive"
                                  $${request.state.course.courseState ===
                                  "courseStateActive"
                                    ? html`checked`
                                    : html``}
                                  class="input--radio"
                                />  Active
                              </label>
                              <label
                                class="button button--rectangle button--transparent"
                              >
                                <input
                                  type="radio"
                                  name="courseState"
                                  value="courseStateArchived"
                                  $${request.state.course.courseState ===
                                  "courseStateArchived"
                                    ? html`checked`
                                    : html``}
                                  class="input--radio"
                                />  Archived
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
                                  >(read-only)</span
                                >
                              </label>
                            </form>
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
                              Update course state
                            </button>
                          </div>
                        </div>
                      `
                    : html``}
                  <div
                    css="${css`
                      font-size: var(--font-size--0-75rem);
                      line-height: var(--font-size--0-75rem--line-height);
                    `}"
                  >
                    <button
                      type="button"
                      class="button button--rectangle button--red"
                      javascript="${javascript`
                        radicallyStraightforward.popover({
                          element: this,
                          trigger: "click",
                          remainOpenWhileFocused: true,
                        });
                      `}"
                    >
                      Remove myself from the course
                    </button>
                    <div
                      type="form popover"
                      method="DELETE"
                      action="/courses/${request.state.course
                        .publicId}/settings/participation"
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
                            var(--color--red--5),
                            var(--color--red--5)
                          );
                        `}"
                      >
                        <i class="bi bi-exclamation-triangle-fill"></i> Once you
                        remove yourself from the course, you may only
                        participate again with an invitation.
                      </div>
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
                          Course name confirmation
                        </div>
                        <div css="${css` display: flex; `}">
                          <input
                            type="text"
                            placeholder="${request.state.course.name}"
                            required
                            maxlength="2000"
                            class="input--text"
                            css="${css` flex: 1; `}"
                            javascript="${javascript`
                              this.onvalidate = () => {
                                if (this.value !== ${request.state.course.name})
                                  throw new radicallyStraightforward.ValidationError(
                                    ${`Incorrect course name confirmation: “${request.state.course.name}”`},
                                  );
                              };
                            `}"
                          />
                        </div>
                      </label>
                      <div>
                        <button
                          type="submit"
                          class="button button--rectangle button--red"
                          css="${css`
                            font-size: var(--font-size--0-75rem);
                            line-height: var(--font-size--0-75rem--line-height);
                          `}"
                        >
                          Remove myself from the course
                        </button>
                      </div>
                    </div>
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
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/general-settings$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          name: string;
          information: string;
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      if (
        typeof request.body.name !== "string" ||
        request.body.name.trim() === "" ||
        typeof request.body.information !== "string"
      )
        throw "validation";
      application.database.run(sql`
        update "courses"
        set
          "name" = ${request.body.name},
          "information" = ${request.body.information.trim() !== ""
            ? request.body.information
            : null}
        where
          "id" = ${request.state.course.id};
      `);
      response.setFlash!(html`
        <div class="flash--green">General settings updated successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/invitation-links$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          invitationLinkCourseParticipationRoleInstructorsEnabled: "on";
          invitationLinkCourseParticipationRoleStudentsEnabled: "on";
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      application.database.run(sql`
        update "courses"
        set
          "invitationLinkCourseParticipationRoleInstructorsEnabled" = ${Number(
            request.body
              .invitationLinkCourseParticipationRoleInstructorsEnabled === "on",
          )},
          "invitationLinkCourseParticipationRoleStudentsEnabled" = ${Number(
            request.body
              .invitationLinkCourseParticipationRoleStudentsEnabled === "on",
          )}
        where
          "id" = ${request.state.course.id};
      `);
      response.setFlash!(html`
        <div class="flash--green">Invitation links updated successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/invitation-links/renew$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          renewInvitationLinkCourseParticipationRoleInstructorsToken: "true";
          renewInvitationLinkCourseParticipationRoleStudentsToken: "true";
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      if (
        request.body
          .renewInvitationLinkCourseParticipationRoleInstructorsToken === "true"
      )
        application.database.run(sql`
          update "courses"
          set
            "invitationLinkCourseParticipationRoleInstructorsTokenEncrypted" = ${cryptography.SymmetricEncryption.encrypt(
              application.applicationConfiguration.secretKey,
              cryptoRandomString({ length: 20, type: "numeric" }),
            )}
          where
            "id" = ${request.state.course.id};
        `);
      if (
        request.body.renewInvitationLinkCourseParticipationRoleStudentsToken ===
        "true"
      )
        application.database.run(sql`
          update "courses"
          set
            "invitationLinkCourseParticipationRoleStudentsTokenEncrypted" = ${cryptography.SymmetricEncryption.encrypt(
              application.applicationConfiguration.secretKey,
              cryptoRandomString({ length: 20, type: "numeric" }),
            )}
          where
            "id" = ${request.state.course.id};
        `);
      response.setFlash!(html`
        <div class="flash--green">Invitation link renewed successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  type StateCourseInvitation = Application["types"]["states"]["Course"] & {
    invitationCourse: Application["types"]["states"]["Course"]["course"];
    invitationCourseParticipationCourseParticipationRole:
      "courseParticipationRoleInstructor" | "courseParticipationRoleStudent";
  };

  application.webServer?.push({
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/invitations/(?<invitationLinkToken>[0-9]+)(?:$|/)",
    ),
    handler: (
      request: serverTypes.Request<
        {
          coursePublicId: string;
          invitationLinkToken: string;
        },
        {},
        {},
        {},
        StateCourseInvitation
      >,
      response,
    ) => {
      if (
        typeof request.pathname.coursePublicId !== "string" ||
        typeof request.pathname.invitationLinkToken !== "string"
      )
        return;
      if (request.state.course !== undefined) {
        if (!request.liveConnection)
          response.redirect!(`/courses/${request.state.course.publicId}`);
        return;
      }
      request.state.invitationCourse = application.database.get<{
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
        courseAIEnabled: number;
        courseAIProviderType:
          "openAI" | "anthropic" | "google" | "openAICompatible" | null;
        courseAIProviderAPIKeyEncrypted: string | null;
        courseAIProviderBaseURL: string | null;
        courseAIProviderModel: string | null;
      }>(sql`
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
          "ltiNamesAndRoleProvisioningServicesURL",
          "courseAIEnabled",
          "courseAIProviderType",
          "courseAIProviderAPIKeyEncrypted",
          "courseAIProviderBaseURL",
          "courseAIProviderModel"
        from
          "courses"
        where
          "publicId" = ${request.pathname.coursePublicId};
      `);
      if (request.state.invitationCourse === undefined) return;
      if (
        Boolean(
          request.state.invitationCourse
            .invitationLinkCourseParticipationRoleInstructorsEnabled,
        ) &&
        (() => {
          const invitationLinkCourseParticipationRoleInstructorsToken =
            cryptography.SymmetricEncryption.decrypt(
              application.applicationConfiguration.secretKey,
              request.state.invitationCourse
                .invitationLinkCourseParticipationRoleInstructorsTokenEncrypted,
            );
          return (
            request.pathname.invitationLinkToken.length ===
              invitationLinkCourseParticipationRoleInstructorsToken.length &&
            crypto.timingSafeEqual(
              Buffer.from(request.pathname.invitationLinkToken),
              Buffer.from(
                invitationLinkCourseParticipationRoleInstructorsToken,
              ),
            )
          );
        })()
      )
        request.state.invitationCourseParticipationCourseParticipationRole =
          "courseParticipationRoleInstructor";
      else if (
        Boolean(
          request.state.invitationCourse
            .invitationLinkCourseParticipationRoleStudentsEnabled,
        ) &&
        (() => {
          const invitationLinkCourseParticipationRoleStudentsToken =
            cryptography.SymmetricEncryption.decrypt(
              application.applicationConfiguration.secretKey,
              request.state.invitationCourse
                .invitationLinkCourseParticipationRoleStudentsTokenEncrypted,
            );
          return (
            request.pathname.invitationLinkToken.length ===
              invitationLinkCourseParticipationRoleStudentsToken.length &&
            crypto.timingSafeEqual(
              Buffer.from(request.pathname.invitationLinkToken),
              Buffer.from(invitationLinkCourseParticipationRoleStudentsToken),
            )
          );
        })()
      )
        request.state.invitationCourseParticipationCourseParticipationRole =
          "courseParticipationRoleStudent";
      else {
        delete request.state.invitationCourse;
        return;
      }
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/invitations/(?<invitationLinkToken>[0-9]+)(?:$|/)",
    ),
    handler: (
      request: serverTypes.Request<
        {
          coursePublicId: string;
          invitationLinkToken: string;
        },
        {},
        {},
        {},
        StateCourseInvitation
      >,
      response,
    ) => {
      if (
        typeof request.pathname.coursePublicId !== "string" ||
        typeof request.pathname.invitationLinkToken !== "string"
      )
        return;
      if (request.state.invitationCourse === undefined) {
        response.send(
          application.layouts.main({
            request,
            response,
            head: html`<title>Invalid invitation link · Courselore</title>`,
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
                  Invalid invitation link
                </div>
                <div>Please contact the course instructors.</div>
              </div>
            `,
          }),
        );
        return;
      }
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`
            <title>
              Invitation link · ${request.state.invitationCourse.name} ·
              Courselore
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
                Invitation link
              </div>
              <div
                type="form"
                method="POST"
                action="/courses/${request.pathname
                  .coursePublicId}/invitations/${request.pathname
                  .invitationLinkToken}"
                css="${css`
                  display: flex;
                  flex-direction: column;
                  gap: var(--size--1rem);
                `}"
              >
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
                    Join “${request.state.invitationCourse.name}”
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
      "^/courses/(?<coursePublicId>[0-9]+)/invitations/(?<invitationLinkToken>[0-9]+)(?:$|/)",
    ),
    handler: (
      request: serverTypes.Request<
        {
          coursePublicId: string;
          invitationLinkToken: string;
        },
        {},
        {},
        {},
        StateCourseInvitation
      >,
      response,
    ) => {
      if (
        typeof request.pathname.coursePublicId !== "string" ||
        typeof request.pathname.invitationLinkToken !== "string" ||
        request.state.user === undefined ||
        request.state.invitationCourse === undefined
      )
        return;
      application.database.transaction(() => {
        application.database.run(sql`
          insert into
            "courseParticipations" (
              "publicId",
              "user",
              "course",
              "courseParticipationRole",
              "decorationColor",
              "mostRecentlyVisitedMode",
              "mostRecentlyVisitedCourseForumConversation"
            )
          values
            (
              ${cryptoRandomString({ length: 20, type: "numeric" })},
              ${request.state.user!.id},
              ${request.state.invitationCourse!.id},
              ${request.state
                .invitationCourseParticipationCourseParticipationRole!},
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
                "violet",
                "purple",
                "fuchsia",
                "pink",
                "rose",
              ][
                application.database.get<{ count: number }>(sql`
                  select
                    count(*) as "count"
                  from
                    "courseParticipations"
                  where
                    "user" = ${request.state.user!.id};
                `)!.count % 14
              ]},
              ${"courseForum"},
              ${null}
            );
        `);
        application.database.run(sql`
          delete from "coursePendingInvitationEmails"
          where
            "course" = ${request.state.invitationCourse!.id}
            and "email" = ${request.state.user!.email};
        `);
      });
      response.redirect!(`/courses/${request.state.invitationCourse.publicId}`);
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/invitation-emails$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseParticipationRole:
            | "courseParticipationRoleInstructor"
            | "courseParticipationRoleStudent";
          coursePendingInvitationEmails: string;
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      if (
        (request.body.courseParticipationRole !==
          "courseParticipationRoleInstructor" &&
          request.body.courseParticipationRole !==
            "courseParticipationRoleStudent") ||
        typeof request.body.coursePendingInvitationEmails !== "string" ||
        request.body.coursePendingInvitationEmails.trim() === ""
      )
        throw "validation";
      const addresses = emailAddresses.parseAddressList(
        request.body.coursePendingInvitationEmails.replaceAll(/\n+/g, " , "),
      );
      if (
        addresses === null ||
        addresses.length === 0 ||
        addresses.some(
          (address) =>
            address.type !== "mailbox" ||
            address.address.match(utilities.emailRegExp) === null,
        )
      )
        throw "validation";
      for (const address of addresses) {
        const userEmail =
          address.type === "mailbox"
            ? address.address
            : (() => {
                throw new Error();
              })();
        if (
          application.database.get(sql`
            select
              true
            from
              "courseParticipations"
              join "users" on "courseParticipations"."user" = "users"."id"
              and "users"."email" = ${userEmail}
            where
              "courseParticipations"."course" = ${request.state.course.id};
          `) !== undefined ||
          application.database.get(sql`
            select
              true
            from
              "coursePendingInvitationEmails"
            where
              "coursePendingInvitationEmails"."course" = ${request.state.course
                .id}
              and "coursePendingInvitationEmails"."email" = ${userEmail};
          `) !== undefined
        )
          continue;
        const coursePendingInvitationEmailToken = cryptoRandomString({
          length: 20,
          type: "numeric",
        });
        application.database.run(sql`
          insert into
            "coursePendingInvitationEmails" (
              "publicId",
              "tokenTokenHash",
              "course",
              "email",
              "courseParticipationRole"
            )
          values
            (
              ${cryptoRandomString({ length: 20, type: "numeric" })},
              ${cryptography.TokenHash.hash(coursePendingInvitationEmailToken)},
              ${request.state.course.id},
              ${userEmail},
              ${request.body.courseParticipationRole}
            );
        `);
        application.database.backgroundJob({
          type: "email",
          parameters: {
            from: {
              name: `${request.state.course.name} · Courselore`,
              address: application.userConfiguration.email.send.from,
            },
            to: userEmail,
            subject: `Invitation`,
            html: html`
              <p>
                You’re invited to join the course “${request.state.course.name}”
                on Courselore with the following email address:
                <code>${userEmail}</code>
              </p>
              <p>
                If you wish to join, please follow this invitation link:
                <a
                  href="https://${application.userConfiguration
                    .hostname}/courses/${request.state.course
                    .publicId}/invitation-emails/${coursePendingInvitationEmailToken}"
                  >https://${application.userConfiguration
                    .hostname}/courses/${request.state.course
                    .publicId}/invitation-emails/${coursePendingInvitationEmailToken}</a
                >
              </p>
              <p>
                If you believe that this was a mistake, please report the issue
                to
                <a
                  href="mailto:${application.userConfiguration
                    .systemAdministratorEmail ??
                  "system-administrator@courselore.org"}?${new URLSearchParams({
                    subject: "Potential invitation issue",
                    body: `Course: ${request.state.course.publicId}\n\nEmail: ${userEmail}`,
                  })
                    .toString()
                    .replaceAll("+", "%20")}"
                  >${application.userConfiguration.systemAdministratorEmail ??
                  "system-administrator@courselore.org"}</a
                >
              </p>
            `,
          },
        });
      }
      response.setFlash!(html`
        <div class="flash--green">Invitation emails sent successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  type StateCoursePendingInvitationEmail =
    Application["types"]["states"]["Course"] & {
      invitationCourse: Application["types"]["states"]["Course"]["course"];
      coursePendingInvitationEmail: {
        id: number;
        publicId: string;
        tokenTokenHash: string;
        email: string;
        courseParticipationRole:
          | "courseParticipationRoleInstructor"
          | "courseParticipationRoleStudent";
      };
    };

  application.webServer?.push({
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/invitation-emails/(?<coursePendingInvitationEmailToken>[0-9]+)(?:$|/)",
    ),
    handler: (
      request: serverTypes.Request<
        {
          coursePublicId: string;
          coursePendingInvitationEmailToken: string;
        },
        {},
        {},
        {},
        StateCoursePendingInvitationEmail
      >,
      response,
    ) => {
      if (
        typeof request.pathname.coursePublicId !== "string" ||
        typeof request.pathname.coursePendingInvitationEmailToken !==
          "string" ||
        request.state.user === undefined
      )
        return;
      if (request.state.course !== undefined) {
        if (!request.liveConnection)
          response.redirect!(`/courses/${request.state.course.publicId}`);
        return;
      }
      request.state.invitationCourse = application.database.get<{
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
        courseAIEnabled: number;
        courseAIProviderType:
          "openAI" | "anthropic" | "google" | "openAICompatible" | null;
        courseAIProviderAPIKeyEncrypted: string | null;
        courseAIProviderBaseURL: string | null;
        courseAIProviderModel: string | null;
      }>(sql`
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
          "ltiNamesAndRoleProvisioningServicesURL",
          "courseAIEnabled",
          "courseAIProviderType",
          "courseAIProviderAPIKeyEncrypted",
          "courseAIProviderBaseURL",
          "courseAIProviderModel"
        from
          "courses"
        where
          "publicId" = ${request.pathname.coursePublicId};
      `);
      if (request.state.invitationCourse === undefined) return;
      request.state.coursePendingInvitationEmail = application.database.get<{
        id: number;
        publicId: string;
        tokenTokenHash: string;
        email: string;
        courseParticipationRole:
          | "courseParticipationRoleInstructor"
          | "courseParticipationRoleStudent";
      }>(sql`
        select
          "id",
          "publicId",
          "tokenTokenHash",
          "email",
          "courseParticipationRole"
        from
          "coursePendingInvitationEmails"
        where
          "tokenTokenHash" = ${cryptography.TokenHash.hash(
            request.pathname.coursePendingInvitationEmailToken,
          )}
          and "course" = ${request.state.invitationCourse.id}
          and "email" = ${request.state.user.email};
      `);
      if (request.state.coursePendingInvitationEmail === undefined) return;
    },
  });

  application.webServer?.push({
    method: "GET",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/invitation-emails/(?<coursePendingInvitationEmailToken>[0-9]+)(?:$|/)",
    ),
    handler: (
      request: serverTypes.Request<
        {
          coursePublicId: string;
          coursePendingInvitationEmailToken: string;
        },
        {},
        {},
        {},
        StateCoursePendingInvitationEmail
      >,
      response,
    ) => {
      if (
        typeof request.pathname.coursePublicId !== "string" ||
        typeof request.pathname.coursePendingInvitationEmailToken !== "string"
      )
        return;
      if (
        request.state.invitationCourse === undefined ||
        request.state.coursePendingInvitationEmail === undefined
      ) {
        response.send(
          application.layouts.main({
            request,
            response,
            head: html`<title>Invalid invitation link · Courselore</title>`,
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
                  Invalid invitation link
                </div>
                <div>Please contact the course instructors.</div>
              </div>
            `,
          }),
        );
        return;
      }
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`
            <title>
              Invitation link · ${request.state.invitationCourse.name} ·
              Courselore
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
                Invitation link
              </div>
              <div
                type="form"
                method="POST"
                action="/courses/${request.pathname
                  .coursePublicId}/invitation-emails/${request.pathname
                  .coursePendingInvitationEmailToken}"
                css="${css`
                  display: flex;
                  flex-direction: column;
                  gap: var(--size--1rem);
                `}"
              >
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
                    Join “${request.state.invitationCourse.name}”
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
      "^/courses/(?<coursePublicId>[0-9]+)/invitation-emails/(?<coursePendingInvitationEmailToken>[0-9]+)(?:$|/)",
    ),
    handler: (
      request: serverTypes.Request<
        {
          coursePublicId: string;
          coursePendingInvitationEmailToken: string;
        },
        {},
        {},
        {},
        StateCoursePendingInvitationEmail
      >,
      response,
    ) => {
      if (
        typeof request.pathname.coursePublicId !== "string" ||
        typeof request.pathname.coursePendingInvitationEmailToken !==
          "string" ||
        request.state.user === undefined ||
        request.state.invitationCourse === undefined ||
        request.state.coursePendingInvitationEmail === undefined
      )
        return;
      application.database.transaction(() => {
        application.database.run(sql`
          insert into
            "courseParticipations" (
              "publicId",
              "user",
              "course",
              "courseParticipationRole",
              "decorationColor",
              "mostRecentlyVisitedMode",
              "mostRecentlyVisitedCourseForumConversation"
            )
          values
            (
              ${cryptoRandomString({ length: 20, type: "numeric" })},
              ${request.state.user!.id},
              ${request.state.invitationCourse!.id},
              ${request.state.coursePendingInvitationEmail!
                .courseParticipationRole},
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
                "violet",
                "purple",
                "fuchsia",
                "pink",
                "rose",
              ][
                application.database.get<{ count: number }>(sql`
                  select
                    count(*) as "count"
                  from
                    "courseParticipations"
                  where
                    "user" = ${request.state.user!.id};
                `)!.count % 14
              ]},
              ${"courseForum"},
              ${null}
            );
        `);
        application.database.run(sql`
          delete from "coursePendingInvitationEmails"
          where
            "id" = ${request.state.coursePendingInvitationEmail!.id};
        `);
      });
      response.redirect!(`/courses/${request.state.invitationCourse.publicId}`);
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/invitation-emails$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          coursePendingInvitationEmailsPublicIds: string[];
          [
            coursePendingInvitationEmailsCourseParticipationRole: `coursePendingInvitationEmails[${string}].courseParticipationRole`
          ]:
            | "courseParticipationRoleInstructor"
            | "courseParticipationRoleStudent";
          coursePendingInvitationEmailsPublicIdsToRemove: string[];
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      request.body.coursePendingInvitationEmailsPublicIds ??= [];
      request.body.coursePendingInvitationEmailsPublicIdsToRemove ??= [];
      if (
        !Array.isArray(request.body.coursePendingInvitationEmailsPublicIds) ||
        request.body.coursePendingInvitationEmailsPublicIds.some(
          (coursePendingInvitationEmailPublicId) =>
            typeof coursePendingInvitationEmailPublicId !== "string" ||
            coursePendingInvitationEmailPublicId.trim() === "" ||
            (request.body[
              `coursePendingInvitationEmails[${coursePendingInvitationEmailPublicId}].courseParticipationRole`
            ] !== "courseParticipationRoleInstructor" &&
              request.body[
                `coursePendingInvitationEmails[${coursePendingInvitationEmailPublicId}].courseParticipationRole`
              ] !== "courseParticipationRoleStudent"),
        ) ||
        !Array.isArray(
          request.body.coursePendingInvitationEmailsPublicIdsToRemove,
        ) ||
        request.body.coursePendingInvitationEmailsPublicIdsToRemove.some(
          (coursePendingInvitationEmailPublicId) =>
            typeof coursePendingInvitationEmailPublicId !== "string" ||
            coursePendingInvitationEmailPublicId.trim() === "",
        )
      )
        throw "validation";
      application.database.transaction(() => {
        for (const coursePendingInvitationEmailPublicId of request.body
          .coursePendingInvitationEmailsPublicIds!) {
          const coursePendingInvitationEmail = application.database.get<{
            id: number;
            publicId: string;
          }>(sql`
            select
              "id",
              "publicId"
            from
              "coursePendingInvitationEmails"
            where
              "course" = ${request.state.course!.id}
              and "publicId" = ${coursePendingInvitationEmailPublicId};
          `);
          if (coursePendingInvitationEmail === undefined) continue;
          application.database.run(sql`
            update "coursePendingInvitationEmails"
            set
              "courseParticipationRole" = ${request.body[
                `coursePendingInvitationEmails[${coursePendingInvitationEmail.publicId}].courseParticipationRole`
              ]!}
            where
              "id" = ${coursePendingInvitationEmail.id};
          `);
        }
        for (const coursePendingInvitationEmailPublicId of request.body
          .coursePendingInvitationEmailsPublicIdsToRemove!) {
          const coursePendingInvitationEmail = application.database.get<{
            id: number;
          }>(sql`
            select
              "id"
            from
              "coursePendingInvitationEmails"
            where
              "course" = ${request.state.course!.id}
              and "publicId" = ${coursePendingInvitationEmailPublicId};
          `);
          if (coursePendingInvitationEmail === undefined) continue;
          application.database.run(sql`
            delete from "coursePendingInvitationEmails"
            where
              "id" = ${coursePendingInvitationEmail.id};
          `);
        }
      });
      response.setFlash!(html`
        <div class="flash--green">
          Pending invitation emails updated successfully.
        </div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/participations$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseParticipationsPublicIds: string[];
          [
            courseParticipationsCourseParticipationRole: `courseParticipations[${string}].courseParticipationRole`
          ]:
            | "courseParticipationRoleInstructor"
            | "courseParticipationRoleStudent";
          courseParticipationsPublicIdsToRemove: string[];
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      request.body.courseParticipationsPublicIds ??= [];
      request.body.courseParticipationsPublicIdsToRemove ??= [];
      if (
        !Array.isArray(request.body.courseParticipationsPublicIds) ||
        request.body.courseParticipationsPublicIds.some(
          (courseParticipationPublicId) =>
            typeof courseParticipationPublicId !== "string" ||
            courseParticipationPublicId.trim() === "" ||
            (request.body[
              `courseParticipations[${courseParticipationPublicId}].courseParticipationRole`
            ] !== "courseParticipationRoleInstructor" &&
              request.body[
                `courseParticipations[${courseParticipationPublicId}].courseParticipationRole`
              ] !== "courseParticipationRoleStudent"),
        ) ||
        !Array.isArray(request.body.courseParticipationsPublicIdsToRemove) ||
        request.body.courseParticipationsPublicIdsToRemove.some(
          (courseParticipationPublicId) =>
            typeof courseParticipationPublicId !== "string" ||
            courseParticipationPublicId.trim() === "",
        )
      )
        throw "validation";
      application.database.transaction(() => {
        for (const courseParticipationPublicId of request.body
          .courseParticipationsPublicIds!) {
          const courseParticipation = application.database.get<{
            id: number;
            publicId: string;
          }>(sql`
            select
              "id",
              "publicId"
            from
              "courseParticipations"
            where
              "course" = ${request.state.course!.id}
              and "publicId" = ${courseParticipationPublicId};
          `);
          if (courseParticipation === undefined) continue;
          application.database.run(sql`
            update "courseParticipations"
            set
              "courseParticipationRole" = ${request.body[
                `courseParticipations[${courseParticipation.publicId}].courseParticipationRole`
              ]!}
            where
              "id" = ${courseParticipation.id};
          `);
        }
        for (const courseParticipationPublicId of request.body
          .courseParticipationsPublicIdsToRemove!) {
          const courseParticipation = application.database.get<{
            id: number;
          }>(sql`
            select
              "id"
            from
              "courseParticipations"
            where
              "course" = ${request.state.course!.id}
              and "publicId" = ${courseParticipationPublicId};
          `);
          if (courseParticipation === undefined) continue;
          application.database.run(sql`
            update "users"
            set
              "mostRecentlyVisitedCourseParticipation" = null
            where
              "mostRecentlyVisitedCourseParticipation" = ${courseParticipation.id};
          `);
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
      });
      response.setFlash!(html`
        <div class="flash--green">
          Course participants updated successfully.
        </div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
      for (const port of application.applicationConfiguration.ports)
        fetch(`http://localhost:${port}/__live-connections`, {
          method: "POST",
          headers: { "CSRF-Protection": "true" },
          body: new URLSearchParams({
            pathname: `^/courses/${request.state.course.publicId}(?:$|/)`,
          }),
        });
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/participations/lti$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          ltiPlatformId: string;
          ltiClientId: string;
          ltiContextId: string;
          ltiNamesAndRoleProvisioningServicesURL: string;
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      if (
        typeof request.body.ltiPlatformId !== "string" ||
        request.body.ltiPlatformId.trim() === "" ||
        typeof request.body.ltiClientId !== "string" ||
        request.body.ltiClientId.trim() === "" ||
        typeof request.body.ltiContextId !== "string" ||
        request.body.ltiContextId.trim() === "" ||
        typeof request.body.ltiNamesAndRoleProvisioningServicesURL !==
          "string" ||
        (() => {
          try {
            new URL(request.body.ltiNamesAndRoleProvisioningServicesURL);
            return false;
          } catch {
            return true;
          }
        })()
      )
        throw "validation";
      request.state.course.ltiPlatformId = request.body.ltiPlatformId;
      request.state.course.ltiClientId = request.body.ltiClientId;
      request.state.course.ltiContextId = request.body.ltiContextId;
      request.state.course.ltiNamesAndRoleProvisioningServicesURL =
        request.body.ltiNamesAndRoleProvisioningServicesURL;
      application.database.run(sql`
        update "courses"
        set
          "ltiPlatformId" = ${request.state.course.ltiPlatformId},
          "ltiClientId" = ${request.state.course.ltiClientId},
          "ltiContextId" = ${request.state.course.ltiContextId},
          "ltiNamesAndRoleProvisioningServicesURL" = ${request.state.course
            .ltiNamesAndRoleProvisioningServicesURL}
        where
          "id" = ${request.state.course.id};
      `);
      response.setFlash!(html`
        <div class="flash--green">
          Learning Management System (LMS) course connected successfully.
        </div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "POST",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/participations/lti/sync$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        application.userConfiguration.lti === undefined ||
        request.state.course === undefined ||
        typeof request.state.course.ltiPlatformId !== "string" ||
        typeof request.state.course.ltiClientId !== "string" ||
        typeof request.state.course.ltiContextId !== "string" ||
        typeof request.state.course.ltiNamesAndRoleProvisioningServicesURL !==
          "string" ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      const platform = application.userConfiguration.lti.platforms.find(
        (platform) =>
          request.state.course!.ltiPlatformId === platform.platformId &&
          request.state.course!.ltiClientId === platform.clientId,
      );
      if (platform === undefined) throw "validation";
      let ltiCourseMembers: {
        email: string;
        name: string;
        courseParticipationRole:
          | "courseParticipationRoleInstructor"
          | "courseParticipationRoleStudent";
      }[] = [];
      try {
        const accessToken = (
          (await (
            await fetch(platform.accessTokenURL, {
              method: "POST",
              body: new URLSearchParams({
                grant_type: "client_credentials",
                scope:
                  "https://purl.imsglobal.org/spec/lti-nrps/scope/contextmembership.readonly",
                client_assertion_type:
                  "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
                client_assertion: await new jose.SignJWT()
                  .setProtectedHeader({
                    typ: "JWT",
                    alg: "RS256",
                    kid: await jose.calculateJwkThumbprint(
                      crypto
                        .createPublicKey(
                          application.userConfiguration.lti.publicKey,
                        )
                        .export({ format: "jwk" }),
                    ),
                  })
                  .setJti(
                    cryptoRandomString({ length: 50, type: "alphanumeric" }),
                  )
                  .setIssuer(platform.clientId)
                  .setAudience(platform.platformId)
                  .setSubject(platform.clientId)
                  .setIssuedAt()
                  .setExpirationTime("5 minutes")
                  .sign(
                    crypto.createPrivateKey(
                      application.userConfiguration.lti.privateKey,
                    ),
                  ),
              }),
            })
          ).json()) as { access_token: string }
        ).access_token;
        let ltiNamesAndRoleProvisioningServicesURL: string | undefined =
          request.state.course.ltiNamesAndRoleProvisioningServicesURL;
        while (typeof ltiNamesAndRoleProvisioningServicesURL === "string") {
          const ltiNamesAndRoleProvisioningServicesResponse = await fetch(
            ltiNamesAndRoleProvisioningServicesURL,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept:
                  "application/vnd.ims.lti-nrps.v2.membershipcontainer+json",
              },
            },
          );
          ltiNamesAndRoleProvisioningServicesURL =
            ltiNamesAndRoleProvisioningServicesResponse.headers
              .get("Link")
              ?.match(/<(?<url>[^>]+)>;\s*rel="next"/)?.groups?.url;
          for (const ltiCourseMember of (
            (await ltiNamesAndRoleProvisioningServicesResponse.json()) as {
              members: {
                status: string;
                email: string;
                name: string;
                roles: string[];
              }[];
            }
          ).members)
            if (
              typeof ltiCourseMember.status === "string" &&
              ltiCourseMember.status.toLowerCase() === "active" &&
              typeof ltiCourseMember.email === "string" &&
              ltiCourseMember.email.match(utilities.emailRegExp) &&
              platform.domains.some((domain) =>
                `.${(ltiCourseMember.email as string).split("@")[1]}`.endsWith(
                  `.${domain}`,
                ),
              ) &&
              typeof ltiCourseMember.name === "string" &&
              ltiCourseMember.name.trim() !== ""
            )
              ltiCourseMembers.push({
                email: ltiCourseMember.email,
                name: ltiCourseMember.name,
                courseParticipationRole:
                  Array.isArray(ltiCourseMember.roles) &&
                  (ltiCourseMember.roles.includes(
                    "http://purl.imsglobal.org/vocab/lis/v2/membership#Instructor",
                  ) ||
                    ltiCourseMember.roles.includes("Instructor"))
                    ? "courseParticipationRoleInstructor"
                    : "courseParticipationRoleStudent",
              });
        }
      } catch (error) {
        request.log("ERROR", String(error));
        response.setFlash!(html`
          <div class="flash--red">
            Failed to sync Course participants from Learning Management System
            (LMS).
          </div>
        `);
        response.redirect!(
          `/courses/${request.state.course.publicId}/settings`,
        );
        return;
      }
      application.database.transaction(() => {
        for (const ltiCourseMember of ltiCourseMembers) {
          const user =
            application.database.get<{ id: number }>(sql`
              select
                "id"
              from
                "users"
              where
                "email" = ${ltiCourseMember.email};
            `) ??
            application.database.get<{ id: number }>(sql`
              select
                *
              from
                "users"
              where
                "id" = ${application.database.run(sql`
                  insert into
                    "users" (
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
                  values
                    (
                      ${cryptoRandomString({ length: 20, type: "numeric" })},
                      ${ltiCourseMember.name},
                      ${ltiCourseMember.email},
                      ${null},
                      ${null},
                      ${null},
                      ${null},
                      ${null},
                      ${null},
                      ${Number(false)},
                      ${null},
                      ${null},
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
                      ][Math.floor(Math.random() * 17)]},
                      ${null},
                      ${"userRoleUser"},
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
                `).lastInsertRowid};
            `)!;
          if (
            application.database.get(sql`
              select
                true
              from
                "courseParticipations"
              where
                "user" = ${user.id}
                and "course" = ${request.state.course!.id};
            `) === undefined
          )
            application.database.run(sql`
              insert into
                "courseParticipations" (
                  "publicId",
                  "user",
                  "course",
                  "courseParticipationRole",
                  "decorationColor",
                  "mostRecentlyVisitedMode",
                  "mostRecentlyVisitedCourseForumConversation"
                )
              values
                (
                  ${cryptoRandomString({ length: 20, type: "numeric" })},
                  ${user.id},
                  ${request.state.course!.id},
                  ${ltiCourseMember.courseParticipationRole},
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
                    "violet",
                    "purple",
                    "fuchsia",
                    "pink",
                    "rose",
                  ][
                    application.database.get<{ count: number }>(sql`
                      select
                        count(*) as "count"
                      from
                        "courseParticipations"
                      where
                        "user" = ${user.id};
                    `)!.count % 14
                  ]},
                  ${"courseForum"},
                  ${null}
                );
            `);
        }
        for (const courseParticipation of application.database.all<{
          id: number;
          user: number;
          ltiState:
            | "ltiStateMissingInLMS"
            | "ltiStateMissingInLMSAndExplicitlyKept"
            | null;
        }>(sql`
          select
            "id",
            "user",
            "ltiState"
          from
            "courseParticipations"
          where
            "course" = ${request.state.course!.id};
        `)) {
          const user = application.database.get<{ id: number; email: string }>(
            sql`
              select
                "id",
                "email"
              from
                "users"
              where
                "id" = ${courseParticipation.user};
            `,
          );
          if (user === undefined) throw new Error();
          application.database.run(sql`
            update "courseParticipations"
            set
              "ltiState" = ${ltiCourseMembers.find(
                (ltiCourseMember) => ltiCourseMember.email === user.email,
              ) !== undefined
                ? null
                : courseParticipation.ltiState === null
                  ? "ltiStateMissingInLMS"
                  : courseParticipation.ltiState}
            where
              "id" = ${courseParticipation.id};
          `);
        }
      });
      response.setFlash!(html`
        <div class="flash--green">
          Course participants from Learning Management System (LMS) synced
          successfully.
        </div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/participations/lti/sync/missing$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseParticipationsPublicIds: string[];
          [
            courseParticipationsAction: `courseParticipations[${string}].action`
          ]: "keep" | "remove";
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      request.body.courseParticipationsPublicIds ??= [];
      if (
        !Array.isArray(request.body.courseParticipationsPublicIds) ||
        request.body.courseParticipationsPublicIds.some(
          (courseParticipationPublicId) =>
            typeof courseParticipationPublicId !== "string" ||
            courseParticipationPublicId.trim() === "" ||
            (request.body[
              `courseParticipations[${courseParticipationPublicId}].action`
            ] !== "keep" &&
              request.body[
                `courseParticipations[${courseParticipationPublicId}].action`
              ] !== "remove"),
        )
      )
        throw "validation";
      application.database.transaction(() => {
        for (const courseParticipationPublicId of request.body
          .courseParticipationsPublicIds!) {
          const courseParticipation = application.database.get<{
            id: number;
            publicId: string;
          }>(sql`
            select
              "id",
              "publicId"
            from
              "courseParticipations"
            where
              "course" = ${request.state.course!.id}
              and "publicId" = ${courseParticipationPublicId};
          `);
          if (courseParticipation === undefined) continue;
          if (
            request.body[
              `courseParticipations[${courseParticipation.publicId}].action`
            ] === "keep"
          )
            application.database.run(sql`
              update "courseParticipations"
              set
                "ltiState" = 'ltiStateMissingInLMSAndExplicitlyKept'
              where
                "id" = ${courseParticipation.id};
            `);
          else if (
            request.body[
              `courseParticipations[${courseParticipation.publicId}].action`
            ] === "remove"
          ) {
            application.database.run(sql`
              update "users"
              set
                "mostRecentlyVisitedCourseParticipation" = null
              where
                "mostRecentlyVisitedCourseParticipation" = ${courseParticipation.id};
            `);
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
        }
      });
      response.setFlash!(html`
        <div class="flash--green">
          Course participants missing in LMS updated successfully.
        </div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
      for (const port of application.applicationConfiguration.ports)
        fetch(`http://localhost:${port}/__live-connections`, {
          method: "POST",
          headers: { "CSRF-Protection": "true" },
          body: new URLSearchParams({
            pathname: `^/courses/${request.state.course.publicId}(?:$|/)`,
          }),
        });
    },
  });

  application.webServer?.push({
    method: "DELETE",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/participations/lti$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      request.state.course.ltiPlatformId = null;
      request.state.course.ltiClientId = null;
      request.state.course.ltiContextId = null;
      request.state.course.ltiNamesAndRoleProvisioningServicesURL = null;
      application.database.run(sql`
        update "courses"
        set
          "ltiPlatformId" = ${request.state.course.ltiPlatformId},
          "ltiClientId" = ${request.state.course.ltiClientId},
          "ltiContextId" = ${request.state.course.ltiContextId},
          "ltiNamesAndRoleProvisioningServicesURL" = ${request.state.course
            .ltiNamesAndRoleProvisioningServicesURL}
        where
          "id" = ${request.state.course.id};
      `);
      response.setFlash!(html`
        <div class="flash--green">
          Learning Management System (LMS) course disconnected successfully.
        </div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/conversation-tags$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseForumConversationRequiresTagging: "on";
          courseForumConversationsTagsPublicIds: string[];
          [
            courseForumConversationsTagsName: `courseForumConversationsTags[${string}].name`
          ]: string;
          [
            courseForumConversationsTagsPrivateToCourseParticipationRoleInstructors: `courseForumConversationsTags[${string}].privateToCourseParticipationRoleInstructors`
          ]: "on";
          courseForumConversationsTagsPublicIdsToRemove: string[];
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor" ||
        request.state.courseForumConversationsTags === undefined
      )
        return;
      request.body.courseForumConversationsTagsPublicIds ??= [];
      request.body.courseForumConversationsTagsPublicIdsToRemove ??= [];
      if (
        !Array.isArray(request.body.courseForumConversationsTagsPublicIds) ||
        request.body.courseForumConversationsTagsPublicIds.some(
          (courseForumConversationsTagPublicId) =>
            typeof courseForumConversationsTagPublicId !== "string" ||
            courseForumConversationsTagPublicId.trim() === "" ||
            typeof request.body[
              `courseForumConversationsTags[${courseForumConversationsTagPublicId}].name`
            ] !== "string" ||
            request.body[
              `courseForumConversationsTags[${courseForumConversationsTagPublicId}].name`
            ]!.trim() === "",
        ) ||
        !Array.isArray(
          request.body.courseForumConversationsTagsPublicIdsToRemove,
        ) ||
        request.body.courseForumConversationsTagsPublicIdsToRemove.some(
          (courseForumConversationsTagPublicId) =>
            typeof courseForumConversationsTagPublicId !== "string" ||
            courseForumConversationsTagPublicId.trim() === "",
        )
      )
        throw "validation";
      application.database.transaction(() => {
        application.database.run(sql`
          update "courses"
          set
            "courseForumConversationRequiresTagging" = ${Number(
              request.body.courseForumConversationRequiresTagging === "on",
            )}
          where
            "id" = ${request.state.course!.id};
        `);
        for (const [
          order,
          courseForumConversationsTagPublicId,
        ] of request.body.courseForumConversationsTagsPublicIds!.entries()) {
          const courseForumConversationsTag =
            request.state.courseForumConversationsTags!.find(
              (courseForumConversationsTag) =>
                courseForumConversationsTagPublicId ===
                courseForumConversationsTag.publicId,
            );
          if (courseForumConversationsTag === undefined)
            application.database.run(sql`
              insert into
                "courseForumConversationsTags" (
                  "publicId",
                  "course",
                  "order",
                  "name",
                  "privateToCourseParticipationRoleInstructors"
                )
              values
                (
                  ${cryptoRandomString({ length: 20, type: "numeric" })},
                  ${request.state.course!.id},
                  ${order},
                  ${request.body[
                    `courseForumConversationsTags[${courseForumConversationsTagPublicId}].name`
                  ]!},
                  ${Number(
                    request.body[
                      `courseForumConversationsTags[${courseForumConversationsTagPublicId}].privateToCourseParticipationRoleInstructors`
                    ] === "on",
                  )}
                );
            `);
          else
            application.database.run(sql`
              update "courseForumConversationsTags"
              set
                "order" = ${order},
                "name" = ${request.body[
                  `courseForumConversationsTags[${courseForumConversationsTagPublicId}].name`
                ]!},
                "privateToCourseParticipationRoleInstructors" = ${Number(
                  request.body[
                    `courseForumConversationsTags[${courseForumConversationsTagPublicId}].privateToCourseParticipationRoleInstructors`
                  ] === "on",
                )}
              where
                "id" = ${courseForumConversationsTag.id};
            `);
        }
        for (const courseForumConversationsTagPublicId of request.body
          .courseForumConversationsTagsPublicIdsToRemove!) {
          const courseForumConversationsTag =
            request.state.courseForumConversationsTags!.find(
              (courseForumConversationsTag) =>
                courseForumConversationsTagPublicId ===
                courseForumConversationsTag.publicId,
            );
          if (courseForumConversationsTag === undefined) continue;
          application.database.run(sql`
            delete from "courseForumConversationTaggings"
            where
              "courseForumConversationsTag" = ${courseForumConversationsTag.id};
          `);
          application.database.run(sql`
            delete from "courseForumConversationsTags"
            where
              "id" = ${courseForumConversationsTag.id};
          `);
        }
      });
      response.setFlash!(html`
        <div class="flash--green">Conversation tags updated successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
      for (const port of application.applicationConfiguration.ports)
        fetch(`http://localhost:${port}/__live-connections`, {
          method: "POST",
          headers: { "CSRF-Protection": "true" },
          body: new URLSearchParams({
            pathname: `^/courses/${request.state.course.publicId}(?:$|/)`,
          }),
        });
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/course-ai$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseAIEnabled: "on";
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      if (request.body.courseAIEnabled === "on")
        application.database.run(sql`
          update "courses"
          set
            "courseAIEnabled" = ${Number(true)}
          where
            "id" = ${request.state.course.id};
        `);
      else
        application.database.run(sql`
          update "courses"
          set
            "courseAIEnabled" = ${Number(false)},
            "courseAIProviderType" = null,
            "courseAIProviderAPIKeyEncrypted" = null,
            "courseAIProviderBaseURL" = null,
            "courseAIProviderModel" = null
          where
            "id" = ${request.state.course.id};
        `);
      response.setFlash!(html`
        <div class="flash--green">Course AI updated successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/course-ai-provider$",
    ),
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
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor" ||
        !Boolean(request.state.course.courseAIEnabled)
      )
        return;
      if (request.body.courseAIProviderEnabled === "on") {
        if (
          (request.body.courseAIProviderType !== "openAI" &&
            request.body.courseAIProviderType !== "anthropic" &&
            request.body.courseAIProviderType !== "google" &&
            request.body.courseAIProviderType !== "openAICompatible") ||
          (typeof request.state.course.courseAIProviderAPIKeyEncrypted !==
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
        application.database.run(sql`
          update "courses"
          set
            "courseAIProviderType" = ${request.body.courseAIProviderType},
            ${typeof request.body.courseAIProviderAPIKey === "string" &&
            0 < request.body.courseAIProviderAPIKey.trim().length
              ? sql`
                  "courseAIProviderAPIKeyEncrypted" = ${cryptography.SymmetricEncryption.encrypt(
                    application.applicationConfiguration.secretKey,
                    request.body.courseAIProviderAPIKey,
                  )},
                `
              : sql``} "courseAIProviderBaseURL" = ${request.body
              .courseAIProviderType === "openAICompatible"
              ? request.body.courseAIProviderBaseURL!
              : null},
            "courseAIProviderModel" = ${request.body.courseAIProviderType ===
            "openAICompatible"
              ? request.body.courseAIProviderModel!
              : null}
          where
            "id" = ${request.state.course.id};
        `);
      } else
        application.database.run(sql`
          update "courses"
          set
            "courseAIProviderType" = null,
            "courseAIProviderAPIKeyEncrypted" = null,
            "courseAIProviderBaseURL" = null,
            "courseAIProviderModel" = null
          where
            "id" = ${request.state.course.id};
        `);
      response.setFlash!(html`
        <div class="flash--green">Course AI provider updated successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/course-ai-sources$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseAISourcesToAdd: serverTypes.RequestBodyFile[];
          courseAISourceVisibility:
            | "courseAISourceVisibilityVisibleByEveryone"
            | "courseAISourceVisibilityUsedByCourseAIButNotVisible";
          courseAISourcesPublicIds: string[];
          [
            courseAISourcesVisibility: `courseAISources[${string}].courseAISourceVisibility`
          ]:
            | "courseAISourceVisibilityVisibleByEveryone"
            | "courseAISourceVisibilityUsedByCourseAIButNotVisible";
          courseAISourcesToRemove: string[];
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor" ||
        !Boolean(request.state.course.courseAIEnabled)
      )
        return;
      request.body.courseAISourcesToAdd ??= [];
      request.body.courseAISourcesPublicIds ??= [];
      request.body.courseAISourcesToRemove ??= [];
      if (
        !Array.isArray(request.body.courseAISourcesToAdd) ||
        request.body.courseAISourcesToAdd.some(
          (courseAISource) => courseAISource.file !== true,
        ) ||
        (0 < request.body.courseAISourcesToAdd.length &&
          request.body.courseAISourceVisibility !==
            "courseAISourceVisibilityVisibleByEveryone" &&
          request.body.courseAISourceVisibility !==
            "courseAISourceVisibilityUsedByCourseAIButNotVisible") ||
        !Array.isArray(request.body.courseAISourcesPublicIds) ||
        request.body.courseAISourcesPublicIds.some(
          (courseAISourcePublicId) =>
            typeof courseAISourcePublicId !== "string" ||
            (request.body[
              `courseAISources[${courseAISourcePublicId}].courseAISourceVisibility`
            ] !== "courseAISourceVisibilityVisibleByEveryone" &&
              request.body[
                `courseAISources[${courseAISourcePublicId}].courseAISourceVisibility`
              ] !== "courseAISourceVisibilityUsedByCourseAIButNotVisible"),
        ) ||
        !Array.isArray(request.body.courseAISourcesToRemove) ||
        request.body.courseAISourcesToRemove.some(
          (courseAISourcePublicId) =>
            typeof courseAISourcePublicId !== "string",
        )
      )
        throw "validation";
      for (const courseAISourceToAdd of request.body.courseAISourcesToAdd) {
        const relativePath = `/files/${cryptoRandomString({
          length: 20,
          characters: "abcdefghijklmnopqrstuvwxyz0123456789",
        })}/${path.basename(courseAISourceToAdd.path)}`;
        const absolutePath = path.join(
          application.userConfiguration.dataDirectory,
          relativePath,
        );
        await fs.mkdir(path.dirname(absolutePath), { recursive: true });
        await fs.copyFile(courseAISourceToAdd.path, absolutePath);
        const courseAISource = application.database.get<{
          id: number;
          publicId: string;
          course: number;
          file: string;
          courseAISourceVisibility:
            | "courseAISourceVisibilityVisibleByEveryone"
            | "courseAISourceVisibilityUsedByCourseAIButNotVisible";
        }>(sql`
          select
            *
          from
            "courseAISources"
          where
            "id" = ${application.database.run(sql`
              insert into
                "courseAISources" (
                  "publicId",
                  "course",
                  "file",
                  "courseAISourceVisibility"
                )
              values
                (
                  ${cryptoRandomString({ length: 20, type: "numeric" })},
                  ${request.state.course.id},
                  ${relativePath},
                  ${request.body.courseAISourceVisibility!}
                );
            `).lastInsertRowid};
        `)!;
        application.database.backgroundJob({
          type: "courseAISource",
          parameters: { courseAISourceId: courseAISource.id },
        });
      }
      for (const courseAISourcePublicId of request.body
        .courseAISourcesPublicIds)
        application.database.run(sql`
          update "courseAISources"
          set
            "courseAISourceVisibility" = ${request.body[
              `courseAISources[${courseAISourcePublicId}].courseAISourceVisibility`
            ]!}
          where
            "publicId" = ${courseAISourcePublicId}
            and "course" = ${request.state.course.id};
        `);
      for (const courseAISourcePublicId of request.body
        .courseAISourcesToRemove) {
        const courseAISource = application.database.get<{ id: number }>(sql`
          select
            "id"
          from
            "courseAISources"
          where
            "publicId" = ${courseAISourcePublicId}
            and "course" = ${request.state.course.id};
        `);
        if (courseAISource === undefined) continue;
        application.database.run(sql`
          delete from "courseAISourceChunks"
          where
            "courseAISource" = ${courseAISource.id};
        `);
        application.database.run(sql`
          delete from "courseAISources"
          where
            "id" = ${courseAISource.id};
        `);
      }
      response.setFlash!(html`
        <div class="flash--green">Course AI sources updated successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  if (application.commandLineArguments.values.type === "backgroundJobWorker") {
    const recursiveCharacterTextSplitter =
      new langChainTextSplitters.RecursiveCharacterTextSplitter({
        chunkSize: 512 * 4,
        chunkOverlap: 128 * 4,
        separators: ["\n\n", "\n", ". ", "! ", "? ", " ", ""],
      });
    application.database.backgroundJobWorker<{ courseAISourceId: number }>(
      { type: "courseAISource" },
      async (parameters) => {
        const courseAISource = application.database.get<{
          id: number;
          file: string;
        }>(sql`
          select
            "id",
            "file"
          from
            "courseAISources"
          where
            "id" = ${parameters.courseAISourceId};
        `);
        if (courseAISource === undefined) return;
        const courseAISourceChunks = new Array<{
          location: string;
          content: string;
          contentLexicalSearch: string;
          contentSemanticSearch: string;
        }>();
        if (courseAISource.file.toLowerCase().endsWith(".pdf"))
          for (const [pageIndex, page] of await (async () => {
            try {
              return (
                await unpdf.extractText(
                  new Uint8Array(
                    await fs.readFile(
                      path.join(
                        application.userConfiguration.dataDirectory,
                        courseAISource.file,
                      ),
                    ),
                  ),
                )
              ).text.entries();
            } catch {
              return [];
            }
          })())
            for (const chunkContent of await recursiveCharacterTextSplitter.splitText(
              page,
            ))
              courseAISourceChunks.push({
                location: `Page ${pageIndex + 1}`,
                content: chunkContent,
                contentLexicalSearch: utilities
                  .tokenize(chunkContent, {
                    stopWords: application.applicationConfiguration.stopWords,
                    stem: (token) => natural.PorterStemmer.stem(token),
                  })
                  .map((tokenWithPosition) => tokenWithPosition.token)
                  .join(" "),
                contentSemanticSearch: await (
                  await fetch("http://localhost:19000/vector-embedding", {
                    method: "POST",
                    headers: { "CSRF-Protection": "true" },
                    body: new URLSearchParams({ text: chunkContent }),
                  })
                ).text(),
              });
        application.database.transaction(() => {
          for (const courseAISourceChunk of courseAISourceChunks)
            application.database.run(sql`
              insert into
                "courseAISourceChunks" (
                  "courseAISource",
                  "location",
                  "content",
                  "contentLexicalSearch",
                  "contentSemanticSearch"
                )
              values
                (
                  ${courseAISource.id},
                  ${courseAISourceChunk.location},
                  ${courseAISourceChunk.content},
                  ${courseAISourceChunk.contentLexicalSearch},
                  vec_f32 (${courseAISourceChunk.contentSemanticSearch})
                );
            `);
        });
      },
    );
  }

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/permissions$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseParticipationRoleStudentsAnonymityAllowed:
            | "courseParticipationRoleStudentsAnonymityAllowedNone"
            | "courseParticipationRoleStudentsAnonymityAllowedCourseParticipationRoleStudents"
            | "courseParticipationRoleStudentsAnonymityAllowedEveryone";
          courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages: "on";
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      if (
        request.body.courseParticipationRoleStudentsAnonymityAllowed !==
          "courseParticipationRoleStudentsAnonymityAllowedNone" &&
        request.body.courseParticipationRoleStudentsAnonymityAllowed !==
          "courseParticipationRoleStudentsAnonymityAllowedCourseParticipationRoleStudents" &&
        request.body.courseParticipationRoleStudentsAnonymityAllowed !==
          "courseParticipationRoleStudentsAnonymityAllowedEveryone"
      )
        throw "validation";
      application.database.run(sql`
        update "courses"
        set
          "courseParticipationRoleStudentsAnonymityAllowed" = ${request.body
            .courseParticipationRoleStudentsAnonymityAllowed},
          "courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages" = ${Number(
            request.body
              .courseParticipationRoleStudentsMayAttachFileOrImagesToTheirMessages ===
              "on",
          )}
        where
          "id" = ${request.state.course.id};
      `);
      response.setFlash!(html`
        <div class="flash--green">Permissions updated successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "PATCH",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/course-state$",
    ),
    handler: async (
      request: serverTypes.Request<
        {},
        {},
        {},
        {
          courseState: "courseStateActive" | "courseStateArchived";
        },
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined ||
        request.state.courseParticipation.courseParticipationRole !==
          "courseParticipationRoleInstructor"
      )
        return;
      if (
        request.body.courseState !== "courseStateActive" &&
        request.body.courseState !== "courseStateArchived"
      )
        throw "validation";
      application.database.run(sql`
        update "courses"
        set
          "courseState" = ${request.body.courseState}
        where
          "id" = ${request.state.course.id};
      `);
      response.setFlash!(html`
        <div class="flash--green">Course state updated successfully.</div>
      `);
      response.redirect!(`/courses/${request.state.course.publicId}/settings`);
    },
  });

  application.webServer?.push({
    method: "DELETE",
    pathname: new RegExp(
      "^/courses/(?<coursePublicId>[0-9]+)/settings/participation$",
    ),
    handler: (
      request: serverTypes.Request<
        {},
        {},
        {},
        {},
        Application["types"]["states"]["Course"]
      >,
      response,
    ) => {
      if (
        request.state.course === undefined ||
        request.state.courseParticipation === undefined
      )
        return;
      application.database.transaction(() => {
        application.database.run(sql`
          update "users"
          set
            "mostRecentlyVisitedCourseParticipation" = null
          where
            "mostRecentlyVisitedCourseParticipation" = ${request.state
              .courseParticipation!.id};
        `);
        application.database.run(sql`
          delete from "courseForumConversationParticipations"
          where
            "courseParticipation" = ${request.state.courseParticipation!.id};
        `);
        application.database.run(sql`
          delete from "courseForumConversationMessageDrafts"
          where
            "createdByCourseParticipation" = ${request.state
              .courseParticipation!.id};
        `);
        application.database.run(sql`
          update "courseForumConversationMessages"
          set
            "createdByCourseParticipation" = null
          where
            "createdByCourseParticipation" = ${request.state
              .courseParticipation!.id};
        `);
        application.database.run(sql`
          update "courseForumConversationMessageViews"
          set
            "courseParticipation" = null
          where
            "courseParticipation" = ${request.state.courseParticipation!.id};
        `);
        application.database.run(sql`
          update "courseForumConversationMessageLikes"
          set
            "courseParticipation" = null
          where
            "courseParticipation" = ${request.state.courseParticipation!.id};
        `);
        application.database.run(sql`
          delete from "courseForumConversationMessageEmailNotificationReplyTokens"
          where
            "courseParticipation" = ${request.state.courseParticipation!.id};
        `);
        for (const courseAIChat of application.database.all<{ id: number }>(sql`
          select
            "id"
          from
            "courseAIChats"
          where
            "courseParticipation" = ${request.state.courseParticipation!.id};
        `)) {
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
            "id" = ${request.state.courseParticipation!.id};
        `);
      });
      response.setFlash!(html`
        <div class="flash--green">
          You removed yourself from “${request.state.course.name}” successfully.
        </div>
      `);
      response.redirect!("/");
      for (const port of application.applicationConfiguration.ports)
        fetch(`http://localhost:${port}/__live-connections`, {
          method: "POST",
          headers: { "CSRF-Protection": "true" },
          body: new URLSearchParams({
            pathname: `^/courses/${request.state.course.publicId}(?:$|/)`,
          }),
        });
    },
  });
};
