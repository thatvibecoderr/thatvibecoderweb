import type { Guide } from "../guides";

/**
 * The full BUG guide. The long scripts sit beside this file and are shown as they are.
 * String.raw keeps the backslashes in the PowerShell snippets.
 */
export const bugGuide: Guide = {
  slug: "bug",
  keyword: "BUG",
  ready: true,
  title: "AI bug-triage agent setup",
  intro:
    "A tester posts a bug in Teams. A read-only Claude agent traces it through the code, and you get a Windows notification with a report: backend or admin webapp, the likely root cause with file and line, and a suggested fix. It never changes code and never posts in Teams.",
  before: [
    {
      title: "How it fits together",
      blocks: [
        {
          type: "flow",
          items: [
            "Tester posts in Teams chat",
            "Power Automate saves a file to OneDrive",
            "OneDrive syncs it to the PC",
            "Watcher script notices the file",
            "Claude bug-triage agent writes a report",
            "Windows notification",
          ],
        },
        {
          type: "text",
          text: "Power Automate runs in Microsoft's cloud, so bugs posted while the PC is off are saved and triaged at the next login. The watcher uses no CPU while waiting. Claude only runs when a bug arrives.",
        },
      ],
    },
    {
      title: "Before you start",
      blocks: [
        {
          type: "list",
          items: [
            "A work Microsoft 365 account with Teams, OneDrive for Business and Power Automate. Only standard connectors are used, so no premium licence is needed.",
            "Windows 10 or 11 with Windows PowerShell 5.1 (built in).",
            "Claude Code CLI installed and logged in. The scripts expect it at `%USERPROFILE%\\.local\\bin\\claude.exe`.",
            "The backend and admin webapp repos cloned on the PC.",
          ],
        },
        { type: "text", text: "Replace these placeholders everywhere they appear:" },
        {
          type: "table",
          head: ["Placeholder", "What to put"],
          rows: [
            ["`<Company>`", "The company part of your work OneDrive folder name, as in `OneDrive - <Company>`"],
            ["`<team chat>`", "The Teams chat where the tester posts bugs"],
            ["`<team chat ID>`", "That chat's ID, found in step 3"],
            ["`<tester display name>`", "The tester's name exactly as Teams shows it"],
            ["`<backend repo path>`", "Full path to the backend repo"],
            ["`<admin webapp repo path>`", "Full path to the admin webapp repo"],
            ["`<UTC offset>`", "Your time zone, for example `UTC+5:30`"],
          ],
        },
      ],
    },
  ],
  steps: [
    {
      title: "Sync the work OneDrive",
      body: "This is the folder where the bug messages will land on your PC.",
      blocks: [
        {
          type: "list",
          ordered: true,
          items: [
            "Open the OneDrive app from the taskbar, then **Settings → Account → Add an account**, and sign in with the work account.",
            "A folder `%USERPROFILE%\\OneDrive - <Company>` appears.",
            "Inside it, create a folder named `Tester Bugs`.",
            "Optional: in **Settings → Account → Choose folders**, sync only `Tester Bugs`.",
          ],
        },
      ],
    },
    {
      title: "Check Claude Code can run in the background",
      body: "Open PowerShell and run:",
      blocks: [
        { type: "code", label: "PowerShell", code: 'Get-Command claude\nclaude -p "reply with OK" --max-turns 1' },
        {
          type: "text",
          text: "It should show the path to `claude.exe` and print `OK`. If it asks you to log in, run `claude` once interactively and log in first.",
        },
      ],
    },
    {
      title: "Build the Power Automate flow",
      body: "Go to make.powerautomate.com and sign in with the work account. The finished flow looks like this:",
      blocks: [
        {
          type: "code",
          label: "Finished flow",
          code: `When a new chat message is added
└ For each
   └ Condition  (conversationId = <team chat ID>)
      ├ True
      │  ├ Get message details
      │  └ Condition 1  (From User Display Name = <tester display name>)
      │     ├ True:  Create file  (OneDrive for Business → /Tester Bugs)
      │     └ False: (nothing)
      └ False: (nothing)`,
        },
        { type: "heading", text: "3.1 Create the flow and trigger" },
        {
          type: "list",
          ordered: true,
          items: [
            "Click **+ Create → Automated cloud flow**.",
            "Flow name: `bug inbox`. Search for `new chat message`, select **When a new chat message is added** (Microsoft Teams), and click **Create**.",
            'Click the trigger box. If the connection shows a ✖ or is greyed out, click **Change connection → Add new** and sign in with the work account. The trigger has no parameters ("No additional information is needed"). It fires for every chat you are in; the next steps filter it.',
          ],
        },
        { type: "heading", text: "3.2 Add Get message details and find the chat ID" },
        {
          type: "list",
          ordered: true,
          items: [
            "Click the **⊕** under the trigger → **Add an action** → search `Get message details` (Microsoft Teams).",
            "**Message:** click in the field, click the ⚡ icon (or type `/`), and pick **Message ID** from the trigger. Power Automate wraps the step in a **For each** loop automatically. Leave it.",
            "**Message type:** choose **Group chat** from the dropdown. Do not type `chat`; the only valid values are `groupchat` and `channel`.",
            "**Group chat:** temporarily pick `<team chat>` from the dropdown, then open the **Code view** tab and copy its ID. It looks like `19:meeting_xxxxxxxx@thread.v2`. This is your `<team chat ID>`.",
            "Back in **Parameters**, change **Group chat**: open the dropdown, scroll to the bottom, click **Enter custom value**, then ⚡ → **Message Conversation ID**. It must be dynamic, otherwise the step fails for messages from other chats.",
          ],
        },
        {
          type: "note",
          text: "**Chat IDs:** group and meeting chats end in `@thread.v2`. One-to-one chats end in `@unq.gbl.spaces`. If a test run shows a `@unq.gbl.spaces` ID, that message came from a personal chat.",
        },
        { type: "heading", text: "3.3 Filter to the team chat" },
        {
          type: "list",
          ordered: true,
          items: [
            "Click the **⊕ between the For each header and Get message details** → **Add an action** → search `Condition` and pick the one under **Control**.",
            "Left box: ⚡ → **conversationId** (from the trigger). Operator: **is equal to**. Right box: paste `<team chat ID>`.",
            "Drag **Get message details** into the green **True** branch of this Condition.",
          ],
        },
        {
          type: "note",
          text: "**Why this order:** Get message details fails with `NotFound` on one-to-one chats. Checking the chat first means messages from other chats stop quietly in **False** instead of failing the run.",
        },
        { type: "heading", text: "3.4 Filter to the tester" },
        {
          type: "list",
          ordered: true,
          items: [
            "Inside **True**, click the **⊕ below Get message details** → add another **Condition** (it is named Condition 1).",
            "Left box: ⚡ → **From User Display Name** (from Get message details). Operator: **is equal to**. Right box: `<tester display name>`.",
          ],
        },
        { type: "heading", text: "3.5 Save the message as a file" },
        {
          type: "list",
          ordered: true,
          items: [
            "Inside **Condition 1 → True**, click **⊕ → Add an action** → search `Create file` and pick **OneDrive for Business** (not plain OneDrive). Sign in with the work account if asked.",
            "**Folder Path:** click the folder icon and choose `/Tester Bugs`.",
            "**File Name:** click the field, click **fx**, paste the expression below into the expression box, and click **Add**. It must show as a purple **fx concat(...)** tag. Typed as plain text, every file gets the same name.",
          ],
        },
        {
          type: "code",
          label: "File Name expression",
          code: "concat(formatDateTime(utcNow(),'yyyyMMdd-HHmmss'),'.html')",
        },
        {
          type: "list",
          ordered: true,
          start: 4,
          items: [
            "**File Content:** insert three ⚡ fields from Get message details, each on its own line (press Enter between them): **From User Display Name**, **Created Date Time**, **Body Content**.",
          ],
        },
        { type: "text", text: "Each saved file then looks like this:" },
        {
          type: "code",
          label: "Example file: Tester Bugs\\20261028-094728.html",
          code: `<tester display name>
2026-10-28T09:47:26.907Z
<ul><li>After booking a paid event, the Expenses screen opens without any expenses.</li></ul>`,
        },
        { type: "heading", text: "3.6 Save and test" },
        {
          type: "list",
          ordered: true,
          items: [
            'Click **Save**. You should see "Your flow is ready to go".',
            "Click **Test → Manually → Test**, then ask the tester to post a test message in `<team chat>` and leave it for a few minutes.",
            "The run should show green ticks on every step, and a new `.html` file should appear in `Tester Bugs` on the PC within a minute.",
          ],
        },
        {
          type: "note",
          text: "**Editor quirks:** Power Automate won't move a step below another step that uses its output. Remove the dependent condition row first, move the step, then add the row back. An empty condition row that refuses to delete is harmless: it compares nothing with nothing and always counts as true.",
        },
      ],
    },
    {
      title: "Create the bug-triage agent",
      body: "These are the agent's instructions. It only gets tools that read.",
      blocks: [
        {
          type: "text",
          text: "Create the folder `%USERPROFILE%\\.claude\\agents` if it doesn't exist, and save this as `bug-triage.md` inside it. Fill in the repo paths and UTC offset.",
        },
        { type: "file", label: "%USERPROFILE%\\.claude\\agents\\bug-triage.md", file: "bug/bug-triage.md" },
      ],
    },
    {
      title: "Create the watcher script",
      body: "It waits for new bug files, runs the agent on each one and shows the notification.",
      blocks: [
        {
          type: "text",
          text: "Create the folder `%USERPROFILE%\\.claude\\bug-triage` and save this as `watcher.ps1` inside it. Fill in the three paths at the top. Keep the file plain ASCII: Windows PowerShell 5.1 misreads UTF-8 files that have no byte-order mark, so avoid typographic quotes and dashes.",
        },
        { type: "file", label: "%USERPROFILE%\\.claude\\bug-triage\\watcher.ps1", file: "bug/watcher.ps1" },
        { type: "heading", text: "What each part does" },
        {
          type: "table",
          head: ["Part", "Purpose"],
          rows: [
            ["`$Blocked`", "Tools the background Claude can never use, so the run stays read-only even if the agent is skipped"],
            ["`Write-Log`", "Appends to `watcher.log` with retries. A failed log write must never end the script."],
            ["`Show-Toast`", "Windows notification. Clicking it opens the report (or the log after a failure)."],
            ["`Invoke-Triage`", "Runs `claude -p` from the backend repo with read access to the bug folder and admin repo, saves the report, shows the notification"],
            ["`Invoke-Scan`", "Triages every `.html` file not yet in `processed.txt`, oldest first. This also catches bugs that arrived while the PC was off."],
            ["Mutex", "Only one copy runs. A second start exits immediately."],
            ["Main loop", "Scan, then sleep until a new file appears or 10 minutes pass"],
          ],
        },
        { type: "text", text: "Check the script for syntax errors without running it. No output means it's fine:" },
        {
          type: "code",
          label: "PowerShell",
          code: String.raw`$e = $null
[void][System.Management.Automation.Language.Parser]::ParseFile("$env:USERPROFILE\.claude\bug-triage\watcher.ps1", [ref]$null, [ref]$e)
$e`,
        },
      ],
    },
    {
      title: "Start the watcher automatically",
      body: "Run this in PowerShell. It doesn't need admin rights.",
      blocks: [
        { type: "file", label: "PowerShell", file: "bug/register-task.ps1" },
        {
          type: "table",
          head: ["Setting", "Why"],
          rows: [
            ["At logon trigger", "Starts the watcher after a reboot or sign-in"],
            ["Every 15 minutes trigger", "Restarts the watcher if it has stopped. A laptop that only sleeps never logs on again, so the logon trigger alone isn't enough."],
            ["No execution time limit", "Otherwise Windows stops the task after 3 days"],
            ["Multiple instances: IgnoreNew", "Extra starts do nothing while it is running. The task's last result then shows `0x800710E0`, which is expected."],
          ],
        },
        { type: "text", text: "Confirm it started:" },
        {
          type: "code",
          label: "PowerShell",
          code: String.raw`(Get-ScheduledTask -TaskName 'Bug Watcher').State
Get-Content "$env:USERPROFILE\.claude\bug-triage\watcher.log" -Tail 3`,
        },
        { type: "text", text: "The state should be `Running` and the log should end with `Watcher started`." },
      ],
    },
    {
      title: "Test the whole pipeline",
      body: "Follow one bug from the Teams chat to the notification.",
      blocks: [
        {
          type: "list",
          ordered: true,
          items: [
            "Ask the tester to post a real or test bug in `<team chat>`.",
            "In Power Automate, the newest run of **bug inbox** shows green ticks and Create file ran.",
            "A new `.html` file appears in `Tester Bugs`.",
            "`watcher.log` shows `Triaging <file>`, then `Report saved` a few minutes later.",
            "A report appears in `Tester Bugs\\reports\\` and a Windows notification pops up. Clicking it opens the report.",
          ],
        },
      ],
    },
  ],
  after: [
    {
      title: "Files",
      blocks: [
        {
          type: "table",
          head: ["File", "Purpose"],
          rows: [
            ["`%USERPROFILE%\\.claude\\agents\\bug-triage.md`", "Agent instructions"],
            ["`%USERPROFILE%\\.claude\\bug-triage\\watcher.ps1`", "Watcher script"],
            ["`%USERPROFILE%\\.claude\\bug-triage\\processed.txt`", "Bug files already triaged"],
            ["`%USERPROFILE%\\.claude\\bug-triage\\watcher.log`", "Activity and errors"],
            ["`OneDrive - <Company>\\Tester Bugs\\*.html`", "Bug messages saved by the flow"],
            ["`OneDrive - <Company>\\Tester Bugs\\reports\\*.md`", "Triage reports"],
          ],
        },
      ],
    },
    {
      title: "Troubleshooting",
      blocks: [
        {
          type: "table",
          head: ["Symptom", "Likely cause", "Fix"],
          rows: [
            [
              "Tester posted, but no file in Tester Bugs",
              "Flow failed or a connection expired (for example after a password change)",
              "Power Automate → bug inbox → Run history. Open the failed run and sign in to the connection again.",
            ],
            [
              "Save fails: threadType must be groupchat or channel",
              "Message type typed as `chat`",
              "Pick **Group chat** from the dropdown",
            ],
            [
              "Run fails at Get message details: NotFound",
              "The step runs before the chat filter, on a one-to-one chat",
              "Move it inside the chat Condition's True branch (step 3.3)",
            ],
            [
              "Files keep overwriting each other",
              "File Name typed as plain text",
              "Re-insert it through **fx** (step 3.5)",
            ],
            [
              "File arrived but no report",
              "Watcher not running",
              "Run `Start-ScheduledTask -TaskName 'Bug Watcher'` and check `watcher.log`",
            ],
            [
              '"Bug triage failed" notification',
              "Claude error, logged out, or no network",
              "Read `watcher.log`, fix the cause, then delete that file's line from `processed.txt` to retry",
            ],
            [
              "Watcher exits right after starting",
              "Another program is locking `watcher.log` (for example a `tail -F`)",
              "Close that program. Opening the log in an editor is fine.",
            ],
            [
              "Tester's name or the chat changes",
              "Filters no longer match",
              "Update Condition 1 or the first Condition",
            ],
          ],
        },
        {
          type: "text",
          text: "To pause everything, turn off the flow in Power Automate and disable the **Bug Watcher** task in Task Scheduler.",
        },
      ],
    },
    {
      title: "Approaches that didn't work",
      blocks: [
        {
          type: "list",
          items: [
            "**Claude's Microsoft 365 connector:** needs tenant admin consent, which most work accounts can't grant.",
            "**Reading Windows notifications:** current Teams shows its own pop-ups that never reach the Windows notification store.",
            "**Claude checking Teams in a browser on a timer:** not instant, uses tokens on every check, and breaks when Teams logs out.",
          ],
        },
      ],
    },
  ],
};
