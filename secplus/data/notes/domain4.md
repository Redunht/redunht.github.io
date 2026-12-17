# 4.1 Given a scenario, apply mitigating controls, techniques, and solutions to secure the environment.
## Choose the control that fits the problem
| Problem | Control |
|---|---|
| Malware spreads from PC to PC | **Segmentation** |
| Users run unapproved programs | **Application control** with **allow lists** |
| Unknown attachment must be examined | **Sandboxing** |
| Web application is attacked with injection | **Web application firewall (WAF)** plus a code fix |
| Too many login requests from one source | **Rate-limiting requests** |
| Confidential files leave by email | **Data loss prevention (DLP)** |
| Lost company phone | **Mobile device management (MDM)** remote wipe |
| Unpatched laptop joins the network | **Network access control** with posture check |

**Allow lists** permit only known items: strong, with more upkeep. **Block lists** stop known bad items: easy, but they miss anything new.

## Hardening and access controls
```flow
Start from a secure baseline
Remove unneeded software and services
Change default credentials
Patch
Restrict access and log it
Check for drift
```

- **Operating systems security:** **Group Policy** pushes settings to Windows computers. **Security-enhanced Linux (SELinux)** enforces mandatory access control, so even a process running as root is limited to what policy allows.
- **Access controls** should name groups and roles, not individuals.

## Firewalls and filtering
| Type | Decides by |
|---|---|
| **Rule-based** | An ordered list. First match wins, and unmatched traffic is denied. |
| **Layer 4** | Addresses, ports and protocol |
| **Layer 7** | The application and its content |
| **WAF** | Web requests to your own applications |
| **Unified threat management (UTM)** | Several functions in one box: simple for small sites, but one point of failure |

Put specific rules above general ones. A broad allow near the top makes every rule under it useless.

A **content filter** controls which sites users reach. **Agent-based** filtering works wherever the laptop goes. A **centralized proxy** covers everything that passes through it.

## Detection and prevention
- An intrusion detection system (**IDS**) watches and alerts. An intrusion prevention system (**IPS**) sits inline and blocks.
- **NIDS/NIPS** (network-based) see network traffic. **HIDS/HIPS** (host-based) see activity on one host, including traffic that was encrypted on the wire. A wireless intrusion prevention system (**WIPS**) finds and blocks rogue wireless devices.
- **Antivirus** recognizes known malware. **Endpoint detection and response (EDR)** records behavior on endpoints and can isolate them. **Extended detection and response (XDR)** combines endpoint, network, email and cloud signals.
- **Monitoring/alerting** turns all of this into action.

## Deception and disruption
| Item | What it is |
|---|---|
| **Honeypot** | A fake system |
| **Honeynet** | A network of them |
| **Honeyfile** | A tempting fake document |
| **Honeytoken** | Fake data or credential that should never be used |
| **Canary account** | A fake account whose use raises an alarm |

Nobody has a legitimate reason to touch them, so alerts are rare and meaningful.

## Network access control
- **802.1X** authenticates a device or user before the port or Wi-Fi opens.
- **Endpoint posture/compliance** checks patching, encryption and protection first, and sends failures to a quarantine network.
- **Captive portals** show a web page before access. They suit guests, but they are not strong authentication.

## Application and repository security
- **Input validation:** accept only the expected type, length and format, checked on the server.
- **Secure cookies:** `Secure` sends only over HTTPS, `HttpOnly` hides the cookie from scripts, `SameSite` limits cross-site sending.
- **Static code analysis** reads code without running it. *Dynamic* analysis tests the running application.
- **Code signing** proves who published the code and that it is unchanged.
- **Secrets scanning** in **repositories** finds keys before they are published.

## Email security
| Standard | What it does |
|---|---|
| **Sender Policy Framework (SPF)** | DNS record listing servers allowed to send for the domain |
| **DomainKeys Identified Mail (DKIM)** | Signs the message so the receiver can check that it was not altered |
| **Domain-based Message Authentication, Reporting, and Conformance (DMARC)** | Requires SPF or DKIM to match the visible From domain, sets the policy (none, quarantine, reject) and asks for reports |
| **Brand Indicators for Message Identification (BIMI)** | Shows the brand's logo for mail that passes an enforced DMARC policy |

Start DMARC at `p=none` to collect reports, fix legitimate senders, then move to `quarantine` and `reject`.

## Misconceptions
- A WAF buys time. The vulnerable code still needs fixing.
- SPF alone does not protect the From address that people see. DMARC alignment does.
- Signed code can still be malicious. The signature shows who signed it.

## Learn more
- [CIS Benchmarks (Center for Internet Security)](https://www.cisecurity.org/cis-benchmarks)
- [Trustworthy Email (NIST SP 800-177)](https://csrc.nist.gov/pubs/sp/800/177/r1/final)
- [Input Validation Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)

# 4.2 Explain the security implications of proper hardware, software, and data asset management.
## Why inventory is a security control
You cannot patch, monitor or retire what you do not know about. Forgotten servers and unused accounts are favorite ways in.

## Asset management life cycle
```flow
Planning and scoping
Acquisition and procurement
Assignment and accounting
Monitoring and tracking
Disposal and decommissioning
```

| Stage | Security questions |
|---|---|
| **Planning/scoping** | Which assets count? Who owns the process? What will support cost until retirement? |
| **Acquisition/procurement process** | Is the vendor trustworthy? How long are updates promised? Is the product genuine? |
| **Assignment/accounting** | Who is the owner, what is the classification, where is it? |
| **Monitoring/asset tracking** | Does discovery find anything that is not in the inventory? Is the license valid? |
| **Disposal/decommissioning** | Is data sanitized, access removed and the record closed? |

## Hardware, software and data
- **Hardware:** asset tags, location, warranty, and firmware support dates.
- **Software:** versions, licenses and components. A **software bill of materials (SBOM)** lists the libraries inside a product, so when a library flaw appears you can find affected systems in minutes.
- **Data:** where it is, its classification, its owner and its retention period.

## Sanitizing media
| Method | Use |
|---|---|
| **Clear** | Overwrite for reuse inside the organization |
| **Purge** | Cryptographic erase or degaussing (magnetic media only) before leaving your control |
| **Destroy** | Shred or incinerate when reuse is not wanted |

Keep a **certificate of destruction** with the asset record. Remember the less obvious storage: printers, network devices and phones.

## Worked scenario
A server is retired. Besides wiping its disks, remove its DNS records, firewall rules, certificates, service accounts, backup jobs and monitoring entries, then update the inventory. An old DNS record that points to a released cloud address can be taken over by someone else.

## Misconceptions
- An inventory made once a year is out of date the next day. Automate discovery.
- Degaussing does nothing to solid-state drives.
- Decommissioning is not finished when the machine is switched off.

## Learn more
- [CIS Critical Security Controls](https://www.cisecurity.org/controls)
- [Software Bill of Materials (CISA)](https://www.cisa.gov/topics/information-communications-technology-supply-chain-security/sbom)
- [Guidelines for Media Sanitization (NIST SP 800-88)](https://csrc.nist.gov/pubs/sp/800/88/r2/final)

# 4.3 Given a scenario, perform tasks associated with vulnerability management.
## The cycle
```flow
Identify
Prioritize
Remediate or mitigate
Verify
Report
```

## Identification methods
| Method | Finds |
|---|---|
| **Scanning** | Known flaws and missing patches. A *credentialed* scan logs in and sees far more than an uncredentialed one. |
| **Internet Protocol Address Management (IPAM)** | Which addresses are in use, revealing systems the scanner never covered |
| **Cloud security posture management (CSPM)** | Cloud misconfiguration, such as public storage |
| **Source code review** | Flaws in your own code, by people or tools |
| **Bounty program** | Flaws found by outside researchers, for a reward |

**Responsible disclosure policies** tell researchers how to report, what testing is allowed and when they may publish. Without one, a helpful person may fear legal trouble and stay silent.

## Prioritization
Combine the **severity assessment** (CVSS) with exploitation, exposure and asset value. A **penetration test report review** shows which findings were really usable together.

| Finding | CVSS | Exposure | Known exploited | Order |
|---|---|---|---|---|
| VPN gateway flaw | 8.6 | Internet | Yes | 1 |
| Public web server flaw | 9.1 | Internet | No | 2 |
| Lab server flaw | 9.8 | Isolated | No | 3 |

The highest score is not first: attackers are already using the VPN flaw on a system they can reach.

## False results
- **False positive:** reported, but not real. Check the version or setting, then record an exception.
- **False negative:** real, but not reported. More dangerous, because nobody is looking.

## Remediation, verification and reporting
- **Remediation** removes the flaw (patch, reconfigure, replace). **Mitigation** lowers the risk when a fix is not possible (segment, disable the feature, virtual patch).
- An **exception** needs an owner, a reason, a compensating control and an end date.
- **Verification:** rescan or retest. A closed ticket proves nothing.
- **Reporting:** **internal** reports show trends and overdue items to management. **External** reports go to regulators, customers or the vendor.

## Misconceptions
- A vulnerability scan is not a penetration test. The scan lists possible weaknesses; the test tries to use them.
- "Patched" may mean "installed, waiting for a restart". Verify.
- Scan only systems you are authorized to test.

## Learn more
- [Guide to Enterprise Patch Management Planning (NIST SP 800-40)](https://csrc.nist.gov/pubs/sp/800/40/r4/final)
- [Coordinated Vulnerability Disclosure (CISA)](https://www.cisa.gov/resources-tools/programs/coordinated-vulnerability-disclosure-cvd-program)

# 4.4 Explain security alerting and monitoring concepts and tools.
## What to monitor
**Systems** (logins, changes, resource use), **applications** (errors, unusual transactions) and **infrastructure** (network devices, cloud control plane). Watch the monitoring itself: a silent log source may be a broken agent or an attacker.

## From event to action
```flow
Collect logs
Normalize and aggregate
Correlate
Alert
Triage
Respond
Tune
```

| Activity | Purpose |
|---|---|
| **Log aggregation** | One place, one time format, searchable |
| **Alerting** | Tell someone when a condition is met; **automated alerts** can also start a response |
| **Scanning** | Find weaknesses and changes regularly |
| **Archiving** | Keep logs for investigation and legal needs |
| **Reporting** | Show trends and evidence |
| **Alert tuning** | Reduce false positives without hiding real attacks |

## Tools
| Tool | Role |
|---|---|
| **Security information and event management (SIEM)** | Collects and correlates logs from many sources |
| **Orchestration** (SOAR) | Runs response playbooks across tools |
| **Vulnerability scanners** | Find known weaknesses |
| **Packet analyzer** | Shows the actual content of captured traffic |
| **DLP** | Detects sensitive data leaving |
| **Antivirus** | Detects known malware |
| **Benchmarks** | Secure settings to compare a system against |
| **Network management systems** | Health and status of network devices |
| **Dashboards** | Current state at a glance |

**Agents** give depth and work away from the office, but they need installing. **Agentless** checks are easier to deploy and see less.

## Protocols
| Protocol | Use | Note |
|---|---|---|
| **syslog** | Sends log messages | Severity 0 (emergency) to 7 (debug). Use TLS where possible. |
| **Simple Network Management Protocol (SNMP)** | Device status and traps | Use version 3, which adds authentication and encryption |
| **NetFlow** | Who talked to whom, when and how much | Metadata only, no content |
| **SCAP** | Standard formats for automated compliance and vulnerability checks | Links CVE, CVSS and configuration data |

**Port mirroring** copies a switch port's traffic to a sensor. A busy mirror may drop packets; a network tap is more dependable.

## Worked scenario: alert tuning
A rule "five failed logins" fires 400 times a day. Almost all come from one scanner's service account. Do not switch the rule off. Exclude that account **from its known address only**, and add a second rule: many failures followed by a success.

## Misconceptions
- Collecting everything is not monitoring. Somebody must look and respond.
- Unsynchronized clocks ruin correlation. Use NTP everywhere.
- NetFlow cannot show you what was inside a file transfer.

## Learn more
- [Guide to Computer Security Log Management (NIST SP 800-92)](https://csrc.nist.gov/pubs/sp/800/92/final)
- [SCAP (NIST)](https://csrc.nist.gov/projects/security-content-automation-protocol)

# 4.5 Given a scenario, apply concepts related to identity and access management.
## Account life cycle
```flow
Identity proofing
Provisioning
Permissions assignment
Access review
Change of role
Deprovisioning
```

- **Identity proofing** checks that a person is who they claim before an account is issued.
- **Provisioning/deprovisioning user accounts** should follow HR events automatically. On departure, disable first, revoke sessions, then delete according to policy.
- **Permissions assignments and implications:** every extra right adds damage if the account is stolen. Give rights to groups and roles.

## Account types
| Type | Guidance |
|---|---|
| **User** | Standard rights for daily work |
| **Privileged** (**global** or **local**) | Separate account, MFA, time-limited. Global administrators affect the whole tenant, local ones a single machine. |
| **Service** | Used by software. No interactive login, rotated secret or managed identity. |
| **Third-party** | Named person, limited scope, expiry date |
| **Emergency access** ("break glass") | Sealed, rarely used, alert on every login |

## Single sign-on and federation
**Single sign-on (SSO)** gives one login for many services. **Federation** extends trust between organizations, so partners use their own accounts.

| Technology | Purpose |
|---|---|
| **Security Assertions Markup Language (SAML)** | Passes signed login assertions to web applications |
| **Lightweight Directory Access Protocol (LDAP)** | Queries a directory. Use LDAPS or StartTLS. |
| **OAuth** | Lets an application act on your behalf **without your password**. Authorization, not authentication; OpenID Connect adds the login. |

## Multifactor authentication
| Method | Factor | Note |
|---|---|---|
| **Hard token** | Have | FIDO2 keys resist phishing |
| **Soft token** | Have | Phone app |
| **Biometrics** | Are | Tune false acceptance against false rejection |
| **One-time password (OTP)** | Have | Can be relayed by a fake site |
| **Backup code** | Have | Store offline, single use |

## Access control models
| Model | Access depends on |
|---|---|
| **Role-based** | Job role |
| **Rule-based** | Conditions applied to everyone, such as a firewall rule |
| **Mandatory** | Labels and clearance set by a central authority |
| **Discretionary** | The owner's choice, such as file sharing |
| **Time-based** | Hours or dates |
| **Just-in-time** | Temporary approval for a task |

## Access management and review
**Policies** can be **logical/technical** (conditional access) or **administrative/business** (who approves what). **Authentication** strength should match the risk. An **access review** asks owners to confirm that each person still needs each right. **Account auditing** looks for dormant, shared and over-privileged accounts, and a **policy report** shows how well settings match the rules.

## Passwords and passwordless
- **Passkey:** a key pair tied to the real site. Nothing reusable to steal, and a fake site gets nothing.
- **Passwordless:** sign in with a device or key plus a biometric or PIN.
- **Password managers** make unique, long passwords practical.
- **Password best practices** cover **length**, **complexity**, **reuse**, **expiration** and **age**. Current NIST guidance favors length, blocks known-bad passwords, and requires a change after evidence of compromise instead of on a calendar. Exam scenarios may still follow a traditional policy.
- **Compromised credential monitoring** compares accounts with known breaches.

## Misconceptions
- OAuth alone does not prove who the user is.
- Role-based and rule-based are easy to confuse: *role* is about the job, *rule* is about the condition.
- Disabling an account may not end active sessions. Revoke them too.

## Learn more
- [Digital Identity Guidelines (NIST SP 800-63-4)](https://pages.nist.gov/800-63-4/)
- [Passkeys (FIDO Alliance)](https://fidoalliance.org/passkeys/)

# 4.6 Given a scenario, apply automation and orchestration solutions to secure operations.
## Use cases
| Use case | Example |
|---|---|
| **User provisioning** | HR adds an employee; the account, groups and license follow |
| **Resource provisioning** | New servers built from an approved template |
| **Desired state management** | A tool notices that a setting drifted and restores it |
| **Anomaly detection** | Flag a login or data volume that does not fit the pattern |
| **Ticket management** | Alerts open a ticket with the context attached |

**Automation** performs one task. **Orchestration** connects tasks and tools into a **workflow** through **integrations**, usually APIs.

## Design considerations
- **Guardrails:** limits on what automation may do, such as "isolate at most five computers without approval".
- **Automation logic:** test the conditions, including what happens when a step fails.
- **Process engineering:** repair a bad process before you automate it.
- **Complexity**, **financial** cost and ongoing maintenance.
- **Process risks:** a mistake now happens at machine speed, and the automation account is a valuable target.
- **Deployment** and **CI/CD:** continuous integration tests each change; continuous deployment releases it.

```flow
Commit code
Scan for secrets
Build and unit test
Static analysis and dependency check
Deploy to staging
Dynamic test
Approve and deploy
Monitor
```

## AI in security operations
| Capability | Good for | Watch for |
|---|---|---|
| **Agentic** | Carrying out several steps with tools | Excessive permissions, prompt injection |
| **Chatbot** | Questions, summaries, first triage | Invented answers |
| **Predictive analysis** | Estimating what is likely next | Poor data, false confidence |
| **AI-augmented baselines** | Learning what is normal | Learning an existing compromise as normal |

Keep a person in the loop for actions that are hard to undo.

## Intended outcomes
**Efficiency/time saving**, **enforcing baselines**, **continuous improvements**, **productivity improvements**, **reduced downtime** and **increased proactivity**. In **SecOps**, security and operations share these tools and goals, so fixes arrive sooner.

## Worked scenario
Phishing reports take 40 minutes each. A playbook can extract links, check their reputation, search all mailboxes for the same message and open a ticket in two minutes. Let it *remove* messages automatically only when confidence is high. Otherwise ask an analyst.

## Misconceptions
- Automation does not remove the need for skilled people. It moves them to harder work.
- A script that nobody maintains is technical debt with administrator rights.
- Orchestration is not simply "a lot of automation". It coordinates separate systems.

## Learn more
- [Secure Software Development Framework (NIST SP 800-218)](https://csrc.nist.gov/pubs/sp/800/218/final)
- [DevSecOps Guideline (OWASP)](https://owasp.org/projects/devsecops-guideline)

# 4.7 Summarize concepts associated with incident response activities.
## The response process
```flow
Preparation
Identification
Investigation
Containment
Eradication and recovery
Notification and reporting
Post-incident
```

In practice these overlap. Containment often starts before the investigation is complete, and **notification** deadlines may run from the moment you become aware.

## Preparation
**Roles** and contacts, **playbooks** for common incidents, **training**, and **testing**:

- **Tabletop exercises:** a discussion around a scenario. Cheap, and finds gaps in decisions.
- **Simulation:** people use the real tools against a realistic staged attack.

## Identification
- **Detection** by tools or people.
- **Internal advisory** (a colleague or another team) and **external advisory** (a vendor, a government agency, a customer).
- **Threat hunting:** actively searching for an attacker that no alert has shown, starting from a hypothesis.

## Investigation
- **Digital forensics:** collect and analyze evidence so that it will stand up later.
- **Chain of custody:** who had the evidence, when, and what they did.
- **Preservation:** keep it unchanged with write blockers, hashes and copies.
- **E-discovery:** find and produce electronic records for a legal case.

## Containment, eradication and recovery
- **Containment:** **quarantine/isolation** of hosts, disabling accounts, blocking addresses. Isolate from the network rather than switching off, so that memory survives.
- **Negotiation:** contact with extortionists belongs to management, legal counsel, insurers and specialists, never to an individual technician.
- **Eradication:** remove malware, access and the weakness that let the attacker in.
- **Recovery:** restore from clean backups, change credentials, watch closely.

## Notification/external reporting
Inform **stakeholders**, **customers**, **law enforcement** and regulators as required. **Mandatory** deadlines exist: under the GDPR, the supervisory authority must usually be told within 72 hours of becoming aware of a personal data breach. Use one approved spokesperson.

## Post-incident
- **Lessons learned:** what worked, what did not, without blame.
- **Root cause analysis:** keep asking why, until you reach something you can fix.
- **Post-incident reporting (PIR):** timeline, impact, actions and owners.

## Worked scenario: ransomware on one PC
1. Isolate the PC from the network and leave it powered on.
2. Report it, and open the incident with the responsible team.
3. Check whether other computers or shares are affected.
4. Capture memory and logs.
5. Find the entry point and close it.
6. Rebuild and restore from a backup made before the compromise.
7. Meet notification duties, then hold the review.

## Misconceptions
- Restoring before finding the entry point invites the attacker back.
- Paying a ransom does not guarantee a working key or that the data was deleted.
- Lessons learned is not optional paperwork. It improves the next preparation.

## Learn more
- [Incident Response Recommendations (NIST SP 800-61r3)](https://csrc.nist.gov/pubs/sp/800/61/r3/final)
- [Tabletop Exercise Packages (CISA)](https://www.cisa.gov/resources-tools/services/cisa-tabletop-exercise-packages)

# 4.8 Given a scenario, use data, artifacts and sources to support a security investigation.
## Which log answers the question?
| Question | Look at |
|---|---|
| Who logged in, from where? | **Authentication** logs |
| Who opened the file or the door? | **Access and accounting** logs, **logical** or **physical** |
| What ran on the PC? | **Endpoint** logs, **device** logs |
| What did the website receive? | **Application** and **server** logs |
| Which systems talked? | **Network** logs, NetFlow |
| Who changed the setting? | **Audit** logs |
| Who called or mailed whom? | **Communication** logs |
| When was the document really made? | **Metadata** |

## Data sources
**Vulnerability scans** (was it exposed?), **automated reports**, **NetFlow/Internet Protocol Flow Information Export (IPFIX)** (volume and direction), **surveillance footage**, **security tools**, **dashboards** (where to start) and **packet captures** (exact content, if not encrypted).

## Evidence that holds up
- **File/log integrity:** hash evidence when you collect it. Send logs to a separate system so an attacker cannot rewrite them.
- **System image** types:

| Type | Captures |
|---|---|
| **Memory dump** | Running processes, keys, network connections |
| **Bit-level copy** | Every sector, including deleted and hidden data |
| **Snapshot** | State of a virtual machine at one moment |

Collect the most volatile evidence first:

```flow
CPU registers and cache
Memory
Network connections and running state
Disk
Remote logs and backups
```

## Log-parsing techniques
Normalize the time zone, filter to the time window, then group and count.

```
grep "Failed password" auth.log | grep -oE "[0-9]+(\.[0-9]+){3}" | sort | uniq -c | sort -nr
```
This line counts failed logins per source address, with the busiest first. Regular expressions, SIEM queries and structured formats such as JSON do the same at scale.

## Building a timeline
1. Start from one solid fact, such as the alert.
2. Move backwards to find the first sign of entry.
3. Move forwards to find what was touched.
4. Confirm each step with a second source.
5. Mark what is fact and what is assumption.

## Stakeholders
**Human Resources (HR)** for employee matters, **accounts** for payments and fraud, **legal** for evidence, privacy and notification. Share only what each group needs to know.

## Worked scenario
A 4 GB upload leaves a file server at 02:10. NetFlow shows the destination. The authentication log shows a service account logging in from a workstation at 01:52. The endpoint log on that workstation shows PowerShell starting from an email attachment at 01:47. Three sources agree on one story.

## Misconceptions
- A normal file copy is not a forensic image. It misses deleted data and changes timestamps.
- Work on a copy, never on the original.
- Timestamps can be forged. Compare several sources.

## Learn more
- [Integrating Forensic Techniques into Incident Response (NIST SP 800-86)](https://csrc.nist.gov/pubs/sp/800/86/final)
