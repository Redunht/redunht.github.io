# 3.1 Compare and contrast security implications of different architecture models.
## Cloud models
| Service model | You secure | Provider secures |
|---|---|---|
| Infrastructure as a service (IaaS) | OS, applications, identity, data | Buildings, hardware, virtualization |
| Platform as a service (PaaS) | Applications, identity, data | The above plus OS and runtime |
| Software as a service (SaaS) | Identity, settings, data | Almost everything else |

This split of **responsibility** is the *shared responsibility model*. Your data, your accounts and your configuration are **always** yours.

| Deployment model | Meaning | Think about |
|---|---|---|
| **Public** | Shared provider platform | Tenant isolation, misconfiguration |
| **Private** | Used by one organization | Cost, and you operate more of it |
| **Community** | Shared by organizations with common needs | Agreed rules between members |
| **Hybrid** | Private and public connected | The connection and consistent policy |
| **Multicloud** | Several providers | Different tools and more skills needed |

- **Serverless:** code runs on demand with no server to patch. Focus on function permissions, input validation and dependencies.
- **Infrastructure as Code (IaC):** environments built from files. Consistent and reviewable, but one bad template repeats a mistake everywhere, and secrets must stay out of it.

## Other models
| Model | Strength | Weakness |
|---|---|---|
| **On-premises infrastructure** | Full control | You handle patching, power and hardware |
| **Operational technology (OT)** | Runs physical processes | Long life, hard to patch, safety and availability come first |
| **Air-gapped network** | No network path in | Updates travel by removable media, which becomes the risk |
| **Microservices** | Small parts, separate failures | Many interfaces (APIs) to authenticate and monitor |
| **Logical segmentation** | Flexible: VLANs, firewall rules, cloud security groups | A configuration error can join segments |
| **Physical segmentation** | Separate equipment, strong isolation | Costly and slow to change |

## Technical considerations
**Availability**, **resilience** (continuing through trouble), **usability**, **compute** capacity, **power requirements** and **ease of recovery** all shape the choice.

**Proprietary vs. open source:** proprietary products offer vendor support but hidden code. Open source can be inspected, but somebody must track its updates. Neither is secure by default.

## Business considerations
- **Data sovereignty:** data is subject to the laws of the country where it is stored.
- **Data classification:** decides what may go where.
- **Cost**, **ownership**, **environmental requirements** (cooling, space), **scalability** and **risk**.

## Worked scenario
A hospital wants a cloud patient portal, while imaging machines run an old OS that the vendor will not update. A sensible design puts the portal in a public cloud region that meets data sovereignty rules, and keeps the imaging machines on their own segment, where only the image server can reach them.

## Misconceptions
- Moving to the cloud does not move accountability. A public storage bucket is the customer's mistake.
- An air gap is not absolute. Malware has crossed on USB drives.
- A VLAN separates traffic, but without filtering between VLANs it protects little.

## Learn more
- [Cloud computing definition (NIST SP 800-145)](https://csrc.nist.gov/pubs/sp/800/145/final)
- [Guide to Operational Technology Security (NIST SP 800-82)](https://csrc.nist.gov/pubs/sp/800/82/r3/final)

# 3.2 Given a scenario, manage the security architecture to best protect the infrastructure.
## Zones and device placement
A **security zone** groups systems with similar trust. Traffic between zones passes a control point.

```zones
Internet: untrusted users
Screened subnet: web server, reverse proxy, email gateway
Internal: workstations, printers
Restricted: databases, domain controllers, backups
Management: jump server, out-of-band access
```

| Device | Place it |
|---|---|
| Web application firewall or reverse proxy | In front of public web servers |
| Network intrusion prevention | Inline, where traffic crosses zones |
| Intrusion detection sensor | On a mirrored port or tap |
| Jump server | In the management zone, the only route to administration |
| Database | Never in the screened subnet |

**Attack surface:** remove exposed services first, then protect the rest. **Diversity:** products from different vendors are less likely to share one flaw, at the price of more to learn and manage.

## Zero Trust architecture
- **User authentication:** strong MFA, checked again when the risk changes.
- **Device management:** **inventory** (is this device known?) and **health** (patched, encrypted, protected?).
- **Application access control:** users reach a specific application, not a whole network.

```flow
User requests application
Check identity and MFA
Check device inventory and health
Evaluate policy and context
Grant access to that application only
Keep checking during the session
```

## Secure communication and access
| Need | Option |
|---|---|
| Remote staff reach internal systems | **Virtual private network (VPN)** with MFA, or per-application access |
| Connect two sites | Site-to-site **tunneling** with IPSec |
| Protect web and cloud use from anywhere | **Security Service Edge (SSE)**: secure web gateway, cloud access broker and Zero Trust access as a cloud service |
| Private conversation | **End-to-end encrypted messaging**: only the endpoints can read it |
| Fix a router when the network is down | **Out-of-band management** on a separate path |
| Move files | **File transfer** with SFTP or HTTPS, not FTP |

**Split tunnel** sends only company traffic through the VPN and saves bandwidth. **Full tunnel** sends everything, so company filtering applies to all of it.

**User management** and **user access** still follow least privilege over **remote access**. A VPN account should not reach every server.

## Identity management in the design
- **Group Managed Service Accounts (gMSAs):** Windows services whose long passwords Active Directory creates and rotates. No person knows or types them.
- **Least privilege access accounts:** administrators use a standard account for email and a separate one for administration.
- **Privilege creep:** rights build up as people change roles. Regular access reviews remove them.

## Failure modes
- **Fail open:** traffic passes when the device fails. Favors availability.
- **Fail closed:** traffic stops when the device fails. Favors security.

Human safety comes first. Emergency exit doors must let people out when power fails. A firewall in front of patient records should usually fail closed.

## Misconceptions
- A VPN protects data in transit. It does not make an infected laptop safe.
- A jump server helps only if direct administration is blocked.
- "Fail-safe" for a door means unlocked; "fail-secure" means locked. Read which goal the question gives.

## Learn more
- [Zero Trust Maturity Model (CISA)](https://www.cisa.gov/zero-trust-maturity-model)
- [Group Managed Service Accounts overview (Microsoft Learn)](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-managed-service-accounts/group-managed-service-accounts/group-managed-service-accounts-overview)

# 3.3 Summarize concepts and strategies used to protect data.
## Types and states
- **Structured** data sits in defined fields, such as a database. It is easy to search and label.
- **Unstructured** data is documents, images and chat. It is hard to find and spreads widely.

| State | Where | Protection |
|---|---|---|
| **At rest** | Disks, backups | Disk, file or database encryption |
| **In transit** | Networks | TLS, IPSec |
| **In use** | Memory, on screen | Access control, secure enclaves, privacy screens |

## Data classifications
Classification sets the handling rules. Typical labels:

| Label | Meaning |
|---|---|
| **Public** | No harm if released |
| **Sensitive** | Needs care; limited audience |
| **Confidential** | Serious harm if released |
| **Restricted** | Tightest business access |
| **Critical** | The organization cannot operate without it |
| **Secret** / **Top secret** | Government labels for serious / exceptionally grave damage to national security |

Definitions vary, so follow the organization's own policy.

## Methods used to secure data
| Method | What it does | Reversible? |
|---|---|---|
| **Encryption** | Makes data unreadable without a key | Yes, with the key |
| **Hashing** | Produces a fixed value for comparison | No |
| **Tokenization** | Replaces a value with a random token; the original stays in a vault | Only through the vault |
| **Masking** | Shows part, such as `**** 4821` | Depends on the design |
| **Filtering** | Removes or blocks certain data as it passes | Not applicable |
| **Data transpose** | Rearranges the positions of values so they no longer line up with their owners | If the pattern is known |
| **Deidentification** | Removes links to a person | Sometimes: combined data may reidentify |
| **Obfuscation** | Makes data hard to understand | Often |

Choose by purpose. A support agent who must confirm the last four digits needs **masking**. A shop that charges cards again later without storing numbers needs **tokenization**. Developers who need realistic test data need **deidentified** data.

## Data protection roles
| Role | Responsibility |
|---|---|
| **Data owner** | Senior person accountable; decides classification and access |
| **Data steward** | Looks after quality, meaning and correct labeling |
| **Data custodian** | Runs the technical protection: backups, permissions |
| **Data operator** | Works with the data day to day |
| **Data controller** | Decides why and how personal data is processed |
| **Data subprocessor** | Works for the processor that serves the controller |

## Handling and location
- **Marking and labeling** tell people and DLP tools how to treat a file.
- **Geofencing** allows or blocks access by location.
- **Data location** and **data placement** decide which country, system and storage tier hold the data.
- **Endpoints** are where copies escape. Limit local storage and removable media.

## Data management life cycle
```flow
Creation: classify and label
Management: store and protect
Distribution: share with control
Retention: keep as long as required
Disposal: destroy and record it
```

## Data compliance
**Standards** and laws differ by type: **health data**, **personal information**, **financial** data, **child/minor data** (often needs a parent's consent), **intellectual property** and **legal data** (may be under legal hold).

## Misconceptions
- Keeping everything forever is not safe. Data you no longer hold cannot be stolen.
- Hashing a short value such as a phone number is weak: an attacker can hash every possible number.
- The IT team is usually the **custodian**, not the owner.

## Learn more
- [Guide to Protecting the Confidentiality of PII (NIST SP 800-122)](https://csrc.nist.gov/pubs/sp/800/122/final)
- [PCI Security Standards Council document library](https://www.pcisecuritystandards.org/document_library/)

# 3.4 Explain the importance of resilience and recovery in security architecture.
## Recovery metrics
| Metric | Question |
|---|---|
| **Recovery time objective (RTO)** | How long may the service be down? |
| **Recovery point objective (RPO)** | How much data, measured in time, may we lose? |
| **Mean time to repair (MTTR)** | How long does a repair take on average? |
| **Mean time between failures (MTBF)** | How long does it run between failures on average? |

Example: backups run at midnight and the server fails at 15:00. Fifteen hours of work are lost, so an RPO of four hours is missed. Back up or replicate at least every four hours. Faster hardware would improve RTO, not RPO.

## Site considerations
| Site | Contains | Ready in | Cost |
|---|---|---|---|
| **Hot** | Running systems and current data | Minutes to hours | High |
| **Warm** | Equipment, but data or setup must be completed | Hours to days | Medium |
| **Cold** | Space, power, cooling | Days to weeks | Low |

**Environmental** factors matter: place the second site far enough away that one flood, storm or grid failure does not hit both.

## Redundancy strategies
- **Load balancing** spreads requests across servers.
- **Clustering** makes several servers act as one, with failover.
- **Autoscaling** adds capacity on demand.
- **High availability** combines these so no single part stops the service.
- **Multicloud systems** survive a provider outage.
- **Storage** redundancy: RAID and replication.
- **Platform diversity** across **vendor platform**, **hardware** and **virtualization** stops one flaw from taking everything down.

**Power:** a **surge protector** stops spikes. A **UPS** covers minutes. A **power generator** covers hours or days. A **redundant power supply (RPS)** covers a failed unit inside the equipment.

## Backups
| Property | Why it matters |
|---|---|
| **Retention** | Attackers may wait weeks, so keep older copies too |
| **Immutability** | Nobody, including an attacker with administrator rights, can change or delete the copy during its lock period |
| **Scope** | Include configurations, keys and cloud data, not only files |
| **Restoration testing** | The only proof that a backup works |

## Testing
- **Simulation:** act out a disaster without touching production.
- **Parallel processing:** run the recovery site beside production and compare.
- **Failover:** actually switch over. The most realistic and the most disruptive.

## Plans and capacity
- **Business continuity** keeps essential work going, even by hand.
- **Disaster recovery** restores the technology.
- **Capacity planning** covers people, technology and infrastructure. A recovery site that handles only half the load is not a recovery site.

```flow
Business impact analysis
Set RTO and RPO
Choose site, redundancy and backups
Document the plan
Test
Improve
```

## Misconceptions
- RAID is not a backup. It copies a deletion instantly.
- Replication is not a backup either: encryption by ransomware replicates too.
- RTO is a target. The time you really need is learned by testing.

## Learn more
- [Contingency Planning Guide (NIST SP 800-34)](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- [#StopRansomware Guide (CISA)](https://www.cisa.gov/stopransomware/ransomware-guide)
