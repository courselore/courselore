import html from "@radically-straightforward/html";
import css from "@radically-straightforward/css";
import { Application } from "./application.mjs";

export default async (application: Application): Promise<void> => {
  application.webServer?.push({
    handler: (request, response) => {
      response.statusCode = 404;
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Page not found · Courselore</title>`,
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
                Page not found
              </div>
              <div>
                If you believe that there should be something here, please
                contact the system administrator:<br />
                <a
                  target="_blank"
                  class="link"
                  href="mailto:${
                    application.userConfiguration.systemAdministratorEmail ??
                    "system-administrator@courselore.org"
                  }?${new URLSearchParams({
                    subject: "Page not found",
                    body: `Page: ${request.URL.href}\n\nPlease describe the circumstances under which you reached the page and why you believe that there should be something there:`,
                  })
                    .toString()
                    .replaceAll("+", "%20")}"
                  >${
                    application.userConfiguration.systemAdministratorEmail ??
                    "system-administrator@courselore.org"
                  }</a
                >
              </div>
            </div>
          `,
        }),
      );
    },
  });

  application.webServer?.push({
    error: true,
    handler: (request, response) => {
      response.send(
        application.layouts.main({
          request,
          response,
          head: html`<title>Server error · Courselore</title>`,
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
                Server error
              </div>
              <div>
                This is an issue with Courselore, please report to the system
                administrator:<br />
                <a
                  target="_blank"
                  class="link"
                  href="mailto:${
                    application.userConfiguration.systemAdministratorEmail ??
                    "system-administrator@courselore.org"
                  }?${new URLSearchParams({
                    subject: "Server error",
                    body: `Page: ${request.URL.href}\n\nPlease describe the circumstances under which you ran into the error:`,
                  })
                    .toString()
                    .replaceAll("+", "%20")}"
                  >${
                    application.userConfiguration.systemAdministratorEmail ??
                    "system-administrator@courselore.org"
                  }</a
                >
              </div>
            </div>
          `,
        }),
      );
    },
  });
};
