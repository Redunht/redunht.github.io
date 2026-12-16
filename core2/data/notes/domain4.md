# 4.1 Documentation and support systems
## Tickets
A ticket is the record of a problem from report to closure.

| Field | Example |
|---|---|
| User information | Name, department, contact details. |
| Device information | Asset tag, model, OS. |
| Description | What happens, when it started, exact error text. |
| Category | Hardware, software, network, account. |
| Severity | How bad the business impact is. |
| Escalation level | Tier 1, tier 2, vendor. |
| Progress notes | What was tried and the result. |
| Resolution | What fixed it and how it was verified. |

**Good note:** "14:05 Reproduced error 0x80070005 opening Payroll. Confirmed user is missing from PAY-Users group. Raised access request to the data owner."
**Poor note:** "Fixed it."

## Asset management
- **Inventory lists** and a **CMDB** (configuration management database) recording items and their relationships.
- **Asset tags and IDs**, **assigned users**.
- **Procurement life cycle:** request, approve, buy, deploy, maintain, retire.
- **Warranty and licence** tracking.

## Document types
| Document | Purpose |
|---|---|
| Incident report | What happened during a security or service incident. |
| Standard operating procedure (SOP) | The approved way to do a repeat task. |
| Software installation procedure | Company-specific setup steps. |
| Onboarding checklist | Accounts, devices and access for a new starter. |
| Off-boarding checklist | Disable access, recover assets, preserve data. |
| SLA (internal or external) | Agreed response and resolution times. |
| Knowledge base article | Reusable solution to a known problem. |

## Exam traps
- Document **as you go**, not from memory at the end of the week.
- On departure, **disable** the account first; deleting it can destroy access to data.
- Severity and priority come from business impact, not from how loudly the request arrives.

## Learn more
- [CompTIA 220-1202 exam objectives](https://lecbyo.files.cmp.optimizely.com/download/cefedfb2b8a511ef809306d06d323538)

# 4.2 Change management
## Why it exists
Uncontrolled changes cause outages. Change management makes sure a change is justified, tested, approved, communicated and reversible.

## What a change request contains
Purpose, scope, change type, date and time, affected systems and impact, risk analysis and risk level, implementation steps, **rollback plan**, **backup plan**, test results and **responsible staff**.

| Change type | Meaning |
|---|---|
| Standard | Low risk, routine, pre-approved (for example a routine password policy task from a catalogue). |
| Normal | Needs review and approval before it happens. |
| Emergency | Urgent fix; expedited approval, documented fully afterwards. |

## Flow of a normal change
```flow
Submit request form
Analyse risk and impact
Test in a sandbox
Change advisory board approval
Schedule in a maintenance window
Implement
Verify and get end-user acceptance
Peer review and close
```

- A **change freeze** is a period when changes are not allowed, such as year-end processing.
- A **maintenance window** is the agreed time for disruption.

## Exam traps
- No rollback plan means the change should not proceed.
- "Emergency" does not mean "no record". It means record and review afterwards.
- A technician who spots an unplanned fix during a window should raise it, not quietly do it.

## Learn more
- [CompTIA 220-1202 exam objectives](https://lecbyo.files.cmp.optimizely.com/download/cefedfb2b8a511ef809306d06d323538)

# 4.3 Backup and recovery
## Backup types
| Type | Copies | Restore needs |
|---|---|---|
| Full | Everything | The full backup only. |
| Incremental | Changes since the **last backup of any kind** | Full plus **every** incremental since. |
| Differential | Changes since the **last full** | Full plus the **latest** differential. |
| Synthetic full | A new full assembled from an earlier full and later increments | The synthetic full (and any newer increments). |

Example: full on Sunday, failure on Thursday. With incrementals restore Sunday, Monday, Tuesday, Wednesday. With differentials restore Sunday and Wednesday.

## Recovery and testing
- **In place (overwrite):** replaces current data.
- **Alternative location:** safer when you want to compare or only need a few files.
- A backup is only proven when a **test restore** succeeds. Test on a schedule.

## Rotation and placement
- **Onsite** copies restore quickly; **offsite** copies survive fire, flood and theft.
- **Grandfather-father-son (GFS):** daily (son), weekly (father), monthly (grandfather) sets.
- **3-2-1 rule:** 3 copies of data, on 2 different media types, with 1 offsite.

## Exam traps
- Incrementals are fastest to **back up** and slowest to **restore**.
- RAID and file sync are not backups.
- A backup drive left permanently connected can be encrypted by ransomware along with the PC.

## Learn more
- [Backup, restore and recovery in Windows (Microsoft Support)](https://support.microsoft.com/en-us/windows/experience/backup-recovery/backup-restore-and-recovery-in-windows)

# 4.4 Safety procedures
## Protect the equipment from static
- **ESD wrist strap** and **ESD mat**, connected to ground.
- Hold cards and modules by the edges; store them in **antistatic bags**.
- Self-grounding (touching bare metal of the chassis) helps when no strap is available.

## Protect yourself
- **Disconnect power** before opening a PC, and hold the power button to drain residual charge.
- Do **not** open power supplies or CRT monitors, and do not wear a grounding strap when working around high voltage.
- Keep **equipment grounded**.
- **Lift** with your legs, back straight, load close; get help for heavy items.
- Manage **cables** to prevent trips.
- Wear **safety goggles** and an **air filter mask** for dust or toner.
- **Fire:** use an extinguisher rated for electrical fires (class C in the US, commonly CO2). Never water. Raise the alarm and leave if in doubt.

## Regulations
Comply with local government rules on workplace safety and disposal.

## Exam traps
- ESD protects **components**. Unplugging protects **people**.
- The ESD strap answer is wrong for a PSU or CRT repair.
- Replace a failed power supply as a unit.

## Learn more
- [Lithium-ion battery safety (OSHA)](https://www.osha.gov/sites/default/files/publications/OSHA4480.pdf)

# 4.5 Environmental impacts and controls
## Safety data and disposal
- A **Material Safety Data Sheet (MSDS/SDS)** describes hazards, handling, spill response and disposal for a chemical.
- **Batteries, toner cartridges** and electronics go to approved recycling or hazardous waste handling, not general rubbish.

## The room
| Factor | Too low or poor | Too high or poor |
|---|---|---|
| Humidity | More static discharge | Condensation and corrosion |
| Temperature | Condensation when warmed quickly | Throttling, shutdowns, shorter life |
| Ventilation | Heat builds up; keep vents clear | Strong airflow can pull in dust; clean the filters |

Place equipment off the floor where possible, away from water and heat sources, and keep it clear of dust.

## Cleaning
- Use **compressed air** or an **ESD-safe / toner vacuum**. A household vacuum can create static and spread toner.
- Take dusty equipment to a ventilated area and wear a mask.

## Power problems
| Event | Meaning | Protection |
|---|---|---|
| Surge | Brief over-voltage | Surge suppressor |
| Brownout | Sag in voltage | UPS with regulation |
| Blackout | Total loss | UPS long enough to shut down or start a generator |

A **surge suppressor** does not keep equipment running. A **UPS** (uninterruptible power supply) provides battery power.

## Exam traps
- "Unfamiliar chemical spilled" points to the **SDS**.
- Do not plug laser printers into a small UPS; their current draw can overload it.

## Learn more
- [Used lithium-ion batteries (EPA)](https://www.epa.gov/recycle/used-lithium-ion-batteries)
- [Hazard Communication Standard, 29 CFR 1910.1200 (OSHA)](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200)

# 4.6 Prohibited content, privacy, licensing and policy
## Incident response for a technician
```flow
Recognise and report to management
Preserve the evidence; do not browse or clean
Record who, what, when
Maintain chain of custody
Copy the drive forensically if authorised
Hand over to the responsible team or law enforcement as directed
```
- **Chain of custody:** a continuous record of who held the evidence and when.
- **Order of volatility:** collect the most short-lived evidence first: CPU registers and cache, then RAM, then temporary and swap data, then disk, then remote logs and backups.
- Work on a **copy**, and verify it matches the original with hashes.

## Licensing and agreements
| Term | Meaning |
|---|---|
| EULA | The licence terms a user accepts. |
| Perpetual licence | Use indefinitely, usually one version. |
| Subscription | Use while paying. |
| Personal vs corporate use | Different rights and prices. |
| Open source | Source available under a licence with its own conditions. |
| DRM | Technology that restricts copying or use. |
| NDA / MNDA | Confidentiality agreement, one-way or mutual. |

## Regulated data
Payment card data, government-issued identifiers, personally identifiable information (PII) and healthcare information carry legal duties, including **data retention** periods.

## Policy
- **Acceptable use policy (AUP):** what users may do with company systems.
- **Splash screen / login banner:** states the terms and monitoring notice before sign-in.
- Follow regulatory and business compliance rules.

## Exam traps
- Finding prohibited content: **do not delete it**, and do not investigate on your own. Report it.
- Rebooting destroys evidence held in RAM.
- "Open source" does not mean "no licence".

## Learn more
- [Incident response recommendations (NIST SP 800-61r3)](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-61r3.pdf)

# 4.7 Communication and professionalism
## Appearance and behaviour
- Dress to suit the environment (formal or business casual).
- Be **on time**; if you will be late, tell the customer before the appointment.
- Avoid **distractions**: personal calls, texting, social media, side conversations.

## Listening and language
- **Listen actively:** let the customer finish, take notes, restate the issue to confirm it.
- Ask **open-ended** questions to explore, **closed** questions to confirm.
- Use plain language. Avoid jargon, acronyms and slang.
- Use proper titles and be sensitive to cultural differences.
- Keep a positive, confident attitude.

## Difficult situations
- Do not argue, get defensive or dismiss the problem.
- Do not judge or blame the user.
- Acknowledge the impact, focus on next steps, escalate when needed.
- Never discuss customers or their data on social media.

## Expectations
- Give a realistic timeline and **communicate status**, even when there is no news.
- Offer **repair or replace** options where appropriate.
- **Follow up** to confirm the fix, and document it.

## Confidential material
Do not read files, email or printouts you find while working. Do not move or share them.

## Exam traps
- The best answer usually **listens and clarifies** before fixing.
- "It's not our system, call someone else" is wrong; take ownership of the handover.
- Do not promise a time you cannot control.

## Learn more
- [CompTIA 220-1202 exam objectives](https://lecbyo.files.cmp.optimizely.com/download/cefedfb2b8a511ef809306d06d323538)

# 4.8 Scripting basics
## Script file types
| Extension | Language | Usual platform |
|---|---|---|
| `.bat` | Batch | Windows Command Prompt |
| `.ps1` | PowerShell | Windows (also cross-platform) |
| `.vbs` | VBScript | Windows (legacy) |
| `.sh` | Shell | Linux and macOS |
| `.js` | JavaScript | Browsers and runtimes |
| `.py` | Python | Cross-platform |

## Typical uses
Basic automation, restarting machines, remapping drives, installing applications, automated backups, gathering information and starting updates.

## Small examples
Batch, map a drive:
```
@echo off
net use Z: \\FS01\Team /persistent:yes
```
PowerShell, restart a stopped service:
```
if ((Get-Service Spooler).Status -ne 'Running') {
    Start-Service Spooler
}
```
Shell, copy a folder with today's date:
```
#!/bin/sh
cp -r "$HOME/Documents" "/mnt/backup/docs-$(date +%F)"
```

## Risks to manage
- A script from an unknown source can **install malware**.
- A wrong path or loop can **change system settings** or delete data at scale.
- Runaway resource use can **crash** a browser or system.

Read before you run, test on a non-production machine, keep scripts in version control, and use the least privilege that works. PowerShell's **execution policy** helps prevent accidental script runs; it is not a security boundary.

## Exam traps
- Match the extension to the platform: `.sh` for Linux, `.ps1` for PowerShell.
- A downloaded `.vbs` or `.js` attachment can run directly on Windows: treat it as dangerous.

## Learn more
- [PowerShell remoting requirements (Microsoft Learn)](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_remote_requirements?view=powershell-5.1)

# 4.9 Remote access technologies
## The options
| Technology | Common port | Use |
|---|---|---|
| RDP | TCP 3389 | Full Windows desktop. Hosting needs Pro or higher. |
| VPN | Varies | Encrypted tunnel into a private network. |
| VNC | TCP 5900 | Cross-platform screen sharing. |
| SSH | TCP 22 | Encrypted command line. |
| WinRM | TCP 5985 (HTTP), 5986 (HTTPS) | PowerShell remote management. |
| SPICE | Varies | Display protocol for virtual machines. |
| RMM | Vendor cloud | Monitor, patch and control many devices. |
| Third-party tools | Vendor | Screen sharing, video calls, file transfer, desktop management. |

## Security considerations
- Never expose RDP or VNC directly to the internet; put them behind a **VPN** or gateway.
- Require **MFA** and strong, unique credentials.
- Get the user's **consent**, and tell them when the session ends.
- Limit who can connect, and **log** sessions.
- Watch for **support scams** that ask users to install a remote tool.

## Procedure: support a remote user
```flow
Verify the user's identity
Explain what you will do and get consent
Connect with the approved tool
Fix, avoiding unrelated data
Disconnect and confirm it is closed
Document
```

## Exam traps
- Telnet is unencrypted; SSH is the answer.
- "Cannot connect with Remote Desktop to a Home edition PC": Home cannot host.
- Old Microsoft Remote Assistance is no longer named in the 220-1202 objectives.

## Learn more
- [Enable Remote Desktop (Microsoft Learn)](https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/remotepc/remote-desktop-allow-access)
- [How to use Remote Desktop (Microsoft Support)](https://support.microsoft.com/en-us/windows/experience/connectivity-networking/how-to-use-remote-desktop)

# 4.10 Artificial intelligence basics
## Where AI appears
Assistants inside office suites, search and help desk tools, code and script helpers, meeting summaries and security products.

## Policy
- Follow the organisation's **appropriate use** rules: which tools, which data, which tasks.
- **Plagiarism:** presenting generated or copied work as your own can breach policy.

## Limitations
| Limitation | Meaning |
|---|---|
| Hallucination | Confident but invented facts, commands or links. |
| Bias | Skewed results that reflect the training data. |
| Accuracy | Answers may be outdated or wrong and need checking. |

## Public versus private tools
| Question | Why it matters |
|---|---|
| Data security | Who can see what you type, and where is it stored? |
| Data source | What was the model trained on or grounded in? |
| Data privacy | Could personal or customer data be retained or reused? |

A **private** (organisation-controlled) deployment can keep data inside agreed boundaries. A **public** service may not.

## Procedure: using AI on a ticket
1. Remove names, addresses, keys, passwords and customer data.
2. Use an approved tool.
3. Treat output as a suggestion; verify against vendor documentation.
4. Test commands safely before using them on a real system.
5. Record what you actually did.

## Exam traps
- Pasting a customer database into a public chatbot is a data leak.
- "The AI said so" is not verification.

## Learn more
- [CompTIA 220-1202 exam objectives](https://lecbyo.files.cmp.optimizely.com/download/cefedfb2b8a511ef809306d06d323538)
