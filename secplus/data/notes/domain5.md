# 5.1 Explain the importance of governance, risk, and compliance artifacts.
## How the documents fit together
```zones
Policy: what must be true and why, approved by management
Standard: measurable requirement that supports the policy
Procedure: exact steps to meet the standard
Guideline: recommended advice, not mandatory
```

Example: the **policy** says company data must be protected. The **standard** requires AES-256 disk encryption on laptops. The **procedure** shows how to turn it on and store the recovery key. The **guideline** suggests carrying a privacy screen.

## Guidelines and standards
| Artifact | Meaning |
|---|---|
| **Benchmarks** | Recommended secure settings, such as the CIS Benchmarks |
| **Advisories** | Notices about a current problem |
| **Implementation guides** | How to put something into place |
| **Reference architecture** | A proven design to adapt |
| **Baselines** | The minimum configuration each system must meet |
| **Request for comments (RFC)** | Documents that define internet protocols |

Standards commonly cover **passwords**, **physical security** and **encryption**.

## Procedures and plans
- **Standard operating procedure (SOP):** the approved way to do a routine task.
- **Runbooks:** steps for an operational task or alert, often partly automated.
- **Business continuity** plan: keep essential work going.
- **Disaster recovery** plan: restore technology.

## Policies
| Policy | Sets |
|---|---|
| **Acceptable use policy (AUP)** | What people may do with company systems |
| **Bring your own device (BYOD)** | Conditions for personal devices |
| **Clean desk** | No sensitive material left out |
| **Information security** | Overall goals and responsibilities |
| **Incident response** | Who acts and with what authority |
| **Data classification and retention** | Labels, and how long data is kept |
| **Access control** | Who gets access and who approves it |
| **Data disposal** | How data and media are destroyed |
| **Vulnerability disclosure** | How outsiders can report flaws |
| **Privacy** | How personal data is collected and used |

## Keeping them alive
```flow
Draft with stakeholders
Management approval
Publish and train
Monitor compliance
Review each year or after change
```

A policy that nobody has read cannot be enforced fairly. Record acknowledgements.

## Misconceptions
- Policies do not contain button-by-button steps. Those change too often and belong in procedures.
- Guidelines are optional. Standards are not.
- Security staff advise; **management** owns and approves policy.

## Learn more
- [Cybersecurity Framework 2.0 (NIST)](https://www.nist.gov/cyberframework)
- [Security policy templates (SANS)](https://www.sans.org/information-security-policy)

# 5.2 Explain the impact of risk management processes on the security of the organization.
## The process
```flow
Identify
Assess
Analyze
Treat
Record in the register
Review
```

- **Risk identification:** **asset identification** (what do we have and value?) and **stakeholder ownership** (who answers for it?).
- **Risk assessment:** **scoring** and **categorization**, so that risks can be compared.

## Risk analysis
Analysis considers **impact**, **likelihood/probability**, the risk **owner** and **current mitigations**.

| | Qualitative | Quantitative |
|---|---|---|
| Uses | Words or scales: low, medium, high | Money and frequency |
| Strength | Fast; works with little data | Supports cost decisions |
| Weakness | Subjective | Needs reliable numbers |

**Quantitative formulas**

- Single loss expectancy: **SLE = asset value x exposure factor**
- Annualized rate of occurrence: **ARO = expected events per year**
- Annualized loss expectancy: **ALE = SLE x ARO**

Worked example: a warehouse system is worth $200,000. A flood would destroy 30 percent of it, so SLE = $60,000. Floods come once in five years, so ARO = 0.2. ALE = $60,000 x 0.2 = **$12,000 a year**. A barrier costing $4,000 a year that halves the frequency saves $6,000 a year, so it is worth buying. A $15,000 barrier is not.

## Risk treatment
| Option | Meaning | Example |
|---|---|---|
| **Mitigating** | Reduce likelihood or impact | Add MFA |
| **Transferring** | Share the financial effect | Cyber insurance, contract terms |
| **Avoiding** | Stop the activity | Cancel the risky service |
| **Accepting** | Live with it, knowingly | Signed decision by the owner |

## Risk register
A living list of risks with owner, score, treatment, due date and status. It supports **communication** and regular **reviews**.

## Business-level considerations
- **Business impact analysis:** which processes matter, how long they can stop, and what they depend on.
- **Risk appetite:** how much risk the organization is willing to take.
- **Residual risk:** what remains after controls. *Inherent* risk is what existed before them.
- **Stakeholder involvement** and **management oversight:** business leaders decide; security informs.
- **Regulatory** and **legal** duties can rule out simply accepting a risk.

## Misconceptions
- Insurance transfers money, not accountability or reputation.
- Ignoring a risk is not accepting it. Acceptance is documented by someone with authority.
- Risk never reaches zero. Aim for a residual risk within appetite.

## Learn more
- [Guide for Conducting Risk Assessments (NIST SP 800-30)](https://csrc.nist.gov/pubs/sp/800/30/r1/final)
- [Risk Management Framework (NIST)](https://csrc.nist.gov/projects/risk-management/about-rmf)

# 5.3 Explain the assessment and management processes associated with third-party risk.
## Vendor selection
| Document | Asks |
|---|---|
| **Expression of interest (EOI)** | Who would like to take part? |
| **Request for information (RFI)** | What can you offer? |
| **Request for proposal (RFP)** | How would you solve this, and on what terms? |
| **Request for quote (RFQ)** | What is the price for exactly this? |

**Due diligence** checks finances, security history, certifications, subcontractors and references. Anyone with a **conflict of interest**, such as a relative at the vendor, must declare it and step back from the decision.

## Agreement types
| Agreement | Purpose |
|---|---|
| **Service-level agreement (SLA)** | Promised service levels and remedies |
| **Service-level objective (SLO)** | One measurable target, such as 99.9 percent uptime |
| **Memorandum of understanding (MOU)** | Shared intent, usually not binding |
| **Memorandum of agreement (MOA)** | More specific duties of each party |
| **Non-disclosure agreement (NDA)** | Keeps information confidential |
| **Master services agreement (MSA)** | General terms for all future work |
| **Statement of work (SOW)** | One project: tasks, deliverables, dates |

Typical order: an NDA before sharing details, an MSA for the relationship, then a SOW for each project.

## Vendor monitoring
- **Right to audit** clause: lets you, or someone you appoint, check the vendor.
- **Service-level monitoring** compares delivery with the SLA.
- **Vendor registry:** every vendor, its access, its data and its owner.
- **Vendor assessment:** questionnaires and evidence, repeated by risk level.
- **Compliance attestation:** for example a SOC 2 Type 2 report, which covers how controls worked over a period.
- **Penetration testing** results, or permission to test.

## Limitations/constraints
**Staffing limitations**, **resource availability**, **environment**, **legal and regulatory factors**, **geography/jurisdiction**, **financial/return on investment (ROI)**, **vendor lock-in** (leaving is costly) and **assurance mechanisms** (how you gain confidence without seeing everything).

## Rules of engagement
**Rules of engagement** set the scope, times, methods, contacts and stop conditions for testing or for work on your systems. Agree on them in writing **before** anything starts.

## Ending the relationship
Remove accounts, keys, connections and badges. Get your data back in a usable format and proof of deletion.

## Misconceptions
- A certificate covers a defined scope. Check that your service is inside it.
- You can outsource the work, not the accountability.
- Your vendor's vendors matter as well.

## Learn more
- [Cybersecurity Supply Chain Risk Management (NIST SP 800-161)](https://csrc.nist.gov/pubs/sp/800/161/r1/upd1/final)
- [SOC suite of services (AICPA)](https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services)

# 5.4 Summarize elements of effective security compliance.
## Compliance training and monitoring
- **Data handling** training for everyone who touches regulated data.
- **Anti-money laundering/counter-terrorism financing (AML/CTF):** recognize and report suspicious payments.
- **Anti-bribery:** rules on gifts and payments.
- **Attestations:** a formal statement that something is true, such as "these controls operate".
- **Acknowledgements:** a person confirms that they have read a policy.

Monitoring shows whether rules are followed *all year*, not only before an audit.

## Consequences of non-compliance
| Consequence | Example |
|---|---|
| **Reputational damage** | Customers leave |
| **Financial** | Fines, higher insurance |
| **Legal** | Lawsuits, personal liability |
| **Contractual** | Penalties or a terminated contract |
| **Sanctions** | Restrictions imposed by an authority |
| **Loss of license** | No longer allowed to operate |

## Privacy
| Idea | Meaning |
|---|---|
| **Right to be forgotten** | A person can ask for erasure, within legal limits |
| **Opt-in or opt-out** | Agree first, or be included until you object |
| **Data correction** | Fix wrong personal data |
| **Processing restrictions** | Keep the data but limit its use |
| **Processing prevention** | Object to or stop a use, such as marketing |
| **Controller vs. processor** | The controller decides why and how; the processor acts on instructions |
| **Ownership** | Who is accountable for the data |

Example: a shop that chooses a payroll company is the **controller**. The payroll company is the **processor**. The cloud host used by the payroll company is a **subprocessor**.

## Legal compliance
- **Legal hold:** stop deleting anything relevant to a case, including automatic deletion.
- **Legal orders:** subpoenas and warrants. Pass them to legal counsel; do not answer alone.
- **Data retention requirements:** some records must be kept for a set number of years.

## When rules collide
A customer asks for erasure, but tax law requires the invoices for several years, and a court case is open.

```flow
Verify who is asking
Check for legal hold
Check retention law
Delete what may be deleted
Restrict and keep the rest
Explain and record the decision
```

## Misconceptions
- Compliant does not mean secure. Rules are a minimum.
- A legal hold overrides the normal deletion schedule.
- Privacy and security differ: perfect security can still protect data that should never have been collected.

## Learn more
- [Privacy Framework (NIST)](https://www.nist.gov/privacy-framework)
- [What is GDPR? (GDPR.eu)](https://gdpr.eu/what-is-gdpr/)

# 5.5 Explain concepts associated with audit and assessment activities.
## Gathering data and setting scope
- **Sampling:** check a representative part instead of everything.
- **Questionnaires/surveys**, **interviews** and direct observation.
- **Assertion:** a claim by management that the auditor tests.
- **Scoping** decides what is included. An **audit charter** gives the audit function its authority and independence, and **frequency** follows risk and regulation.

## Reference sources for describing attacks
| Model | View |
|---|---|
| **MITRE ATT&CK** | A detailed catalog of real tactics and techniques. Good for finding gaps in detection. |
| **Cyber Kill Chain** | Seven stages of an attack in order |
| **Diamond Model of Intrusion Analysis** | Links adversary, capability, infrastructure and victim |

```flow
Reconnaissance
Weaponization
Delivery
Exploitation
Installation
Command and control
Actions on objectives
```
These are the Cyber Kill Chain stages. Breaking one early costs least.

## Engagement types
| Type | Examples |
|---|---|
| **Gap analysis** | Compare the current state with a target |
| **Internal** | **Compliance** checks, **audit committee** oversight, **self-assessments** |
| **External** | **Examinations**, **assessments**, **regulatory** audits, **independent third-party audits** |
| **Benchmarking** | Compare with peers or a standard |

External audits carry more weight because the auditor has no stake in the result.

## Penetration testing
| Term | Meaning |
|---|---|
| **Known environment** | Tester has full information. Thorough and efficient. |
| **Partially known environment** | Some information, such as a user account |
| **Unknown environment** | No information. Realistic, but may miss things. |
| **Physical** | Doors, badges, people |
| **Offensive** | Red team: attacks |
| **Defensive** | Blue team: detects and responds |
| **Integrated** | Both work together and share results (purple team) |
| **Passive reconnaissance** | Public sources only, with no contact with the target |
| **Active reconnaissance** | Touches the target, for example port scanning |

Testing requires **written authorization** and agreed rules of engagement. Without them it is an attack.

## Frameworks, standards and testing
- **Industry-based standards** (PCI DSS for payment cards), **international standards** (ISO/IEC 27001) and **region-specific standards** (the EU's GDPR and NIS2).
- **Functional testing:** does the control do what it should?
- **Behavioral testing:** how does the system, or the person, respond in a realistic situation?

## Misconceptions
- A vulnerability scan does not replace a penetration test.
- An audit checks against defined criteria. It is not a search for every weakness.
- A clean report covers the scope and dates on its cover, and nothing more.

## Learn more
- [MITRE ATT&CK](https://attack.mitre.org/)
- [Technical Guide to Information Security Testing and Assessment (NIST SP 800-115)](https://csrc.nist.gov/pubs/sp/800/115/final)

# 5.6 Given a scenario, apply security awareness concepts to improve organizational security.
## Types of training
| Type | When |
|---|---|
| **Initial/onboarding** | Before access to systems |
| **Ongoing** | Short and regular through the year |
| **Targeted** | For a role with special risk: finance, administrators, executives |
| **Corrective** | After a mistake; supportive, not humiliating |

## Delivery mechanisms
| Mechanism | Strength |
|---|---|
| **Learning management system (LMS)** | Tracks who finished what |
| **Self-service portals** | Help at the moment of need |
| **One-to-one** | Best for sensitive roles or repeated trouble |
| **One-to-many** | Reaches everyone quickly |

## Common training topics
- **Social engineering** and **business email compromise (BEC):** verify payment changes by calling a known number.
- **Password and credential management:** password manager, passkeys, refusing unexpected MFA prompts.
- **Remote work/teleworking/hybrid:** home router, private conversations, locked screens.
- **BYOD:** updates, separation of work data, reporting loss.
- **Removable media and cables:** unknown USB drives, and charging cables that contain electronics.
- **Situational awareness:** notice tailgating and unusual behavior.
- **Operational security:** do not reveal travel, projects or technology in public posts.
- **Emerging security topics:** deepfake calls, QR code phishing, AI tools.

## Reporting and monitoring of effectiveness
| Metric | Tells you |
|---|---|
| Completion rate | Who attended, not who learned |
| Phishing click rate | How many fell for it |
| **Reporting rate** | How many warned you. The most useful number. |
| Time to first report | How early the security team can act |

**Managerial reports** show trends by department. **Personnel behavior risk scoring** combines signals to decide who needs extra help. Handle scores as sensitive data and be open about their use.

```flow
Find the risky behavior
Choose audience and message
Deliver
Measure
Adjust and repeat
```

## Worked scenario
The click rate in a simulated phishing test fell from 18 to 9 percent, but only 4 percent reported the message. Fewer clicks is good, yet the security team would hear about a real attack late. Add a one-click report button, thank people who use it, and measure again.

## Misconceptions
- One long yearly course changes little. Short, frequent and relevant works better.
- Punishing people who click teaches them to hide mistakes.
- Awareness supports technical controls. It does not replace them.

## Learn more
- [Building a Cybersecurity and Privacy Learning Program (NIST SP 800-50)](https://csrc.nist.gov/pubs/sp/800/50/r1/final)
- [Recognize and report phishing (CISA)](https://www.cisa.gov/secure-our-world/recognize-and-report-phishing)
