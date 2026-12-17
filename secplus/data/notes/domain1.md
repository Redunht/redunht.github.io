# 1.1 Explain security concepts and controls.
## Defense in depth
No single control is reliable. **Defense in depth** layers different controls so that when one fails, another still stops, slows or reveals the attack.

```zones
Policy and people: acceptable use policy, awareness training, background checks
Physical: fences, guards, badge readers, locked racks
Network: firewall, segmentation, intrusion prevention
Endpoint: hardening, EDR, host firewall
Application: input validation, authentication, secure cookies
Data: encryption, access control, backups
```

Worked example: a user opens a malicious attachment. The email filter missed it, but application control blocks the program, EDR raises an alert, and segmentation keeps the PC away from the database. Three more chances to win after the first control failed.

## The CIA triad
| Goal | Question it answers | Typical controls | Broken by |
|---|---|---|---|
| **Confidentiality** | Can only the right people read it? | Encryption, access control, masking | Data theft, eavesdropping |
| **Integrity** | Is it unchanged and correct? | Hashing, digital signatures, change control | Tampering, log manipulation |
| **Availability** | Can authorized people use it now? | Redundancy, backups, patching | DDoS, ransomware, power loss |

Controls can pull in different directions. Aggressive account lockout protects confidentiality, but it lets an attacker lock real users out, which harms availability.

## AAA and non-repudiation
- **Authentication** proves who or what you are (password, passkey, certificate).
- **Authorization** decides what you may do after that.
- **Accounting** records what you did and when.
- **Non-repudiation** means a person cannot credibly deny an action. A digital signature gives it, because only the signer holds the private key. A shared account destroys it.

## Zero Trust principles and least privilege
**Zero Trust** assumes the network is already hostile. Being "inside" earns nothing.

- **Verify explicitly:** check identity, device health and context on each request.
- **Use least privilege:** grant only what the task needs, for only as long as it is needed.
- **Assume breach:** segment, encrypt and monitor as if an attacker is already present.

A **policy decision point** evaluates each request, and a **policy enforcement point** allows or blocks it.

## Control categories
The category says **how** a control is carried out.

| Category | Carried out by | Examples |
|---|---|---|
| **Technical/logical** | Systems | Firewall, encryption, MFA |
| **Managerial/administrative** | Decisions and oversight | Risk assessment, policy, vendor review |
| **Physical/environmental** | The building | Locks, fences, fire suppression, cooling |
| **Operational** | People following procedures | Awareness training, guard patrols, log review |

## Control types
The type says **what** the control achieves.

| Type | Purpose | Examples |
|---|---|---|
| **Preventive** | Stop it happening | Door lock, firewall deny rule |
| **Deterring** (deterrent) | Discourage the attempt | Warning sign, visible camera |
| **Detective** | Discover it | Log review, motion sensor, IDS |
| **Corrective** | Repair the damage | Restore from backup, quarantine a file |
| **Compensating** | Stand in when the preferred control is not possible | Isolating a system that cannot be patched |
| **Directive** | Tell people what to do | Policy, "authorized personnel only" instruction |

One control can have several types. A camera deters when people see it and detects when someone reviews the footage. On the exam, use the purpose described in the question.

## Misconceptions
- "Compensating" and "corrective" are not synonyms. Compensating **replaces** a missing control; corrective **fixes** something after the event.
- Encryption alone does not prove integrity. Use a hash, message authentication code or signature for that.
- Zero Trust is an approach, not a product you can buy and switch on.

## Learn more
- [Zero Trust Architecture (NIST SP 800-207)](https://csrc.nist.gov/pubs/sp/800/207/final)
- [Security and Privacy Controls (NIST SP 800-53)](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)

# 1.2 Given a scenario, demonstrate the impact of change management processes on security.
## Why change control is a security control
Many outages and exposures start with a well-meant change: a firewall rule opened "for a minute", or an update that silently turned logging off. Change management makes each change justified, reviewed, tested, reversible and recorded.

## The approval process
```flow
Request with owner and reason
Impact analysis
Test and record results
CAB review and approval
Implement in maintenance window
Validate security and function
Update documentation
```

| Element | What it contributes |
|---|---|
| **Change advisory board (CAB)** | Reviews risk, timing and conflicts between changes. |
| **Ownership** | One accountable person for the change and its outcome. |
| **Stakeholders** | Everyone affected has a say, or at least a warning. |
| **Impact analysis** | What could break, who is affected, and which controls change. |
| **Test results** | Evidence from a non-production environment. |
| **Backout planning** | Tested steps that return to the previous state. |
| **Fail forward** | Fix the problem with a new change instead of reversing. Used when going back is impossible or riskier, for example after a one-way database conversion. |
| **Maintenance window** | Agreed time for disruption. |
| **Standard operating procedures (SOPs)** | Repeatable steps, so the result does not depend on who does it. |

## Technical implications to check
- **Allow lists/deny lists:** a new version may have a new file hash, so application control blocks it until the allow list is updated. A forgotten deny rule can break the service.
- **Restricted activities:** what must not be done during the change, such as editing other systems or extending the scope.
- **Downtime:** plan it, announce it, and keep monitoring working through it.
- **Service restart** and **application restart:** confirm that security agents and logging start again too.
- **Legacy applications:** may depend on old protocols. Do not weaken everything for one system; isolate it.
- **Dependencies:** an upgraded library, certificate or database can break something that relies on it.

## Documentation and version control
- **Updating diagrams:** responders use them during an incident. A wrong diagram costs hours.
- **Updating policies/procedures:** otherwise the next person follows steps for a system that no longer exists.
- **Version control:** keeps every version of code, configuration and rule sets, with who changed what and why. It makes a rollback quick and an unauthorized change visible.

## Worked scenario
A team wants to open port 8443 from the internet to a vendor portal before Monday. Good practice:

1. Record the owner, the business reason and an end date for the rule.
2. Analyze the impact: which server is exposed, is it patched, does the web application firewall cover the port?
3. Limit the source to the vendor's addresses instead of "any".
4. Test, obtain approval and implement in the window.
5. Confirm that the rule works **and** that nothing else became reachable.
6. Update the diagram and commit the new rule set to version control.

## Misconceptions
- An **emergency change** still needs authorization and a record. The review is faster or comes afterwards; it is not skipped.
- A backup is not a backout plan until someone has shown that the restore works in the time available.
- "It worked in testing" does not cover dependencies that exist only in production.

## Learn more
- [Guide for Security-Focused Configuration Management (NIST SP 800-128)](https://csrc.nist.gov/pubs/sp/800/128/upd1/final)

# 1.3 Explain the importance of using appropriate cryptographic solutions.
## Symmetric and asymmetric encryption
| | Symmetric | Asymmetric |
|---|---|---|
| Keys | One shared secret key | A key pair: public and private |
| Speed | Fast, suits bulk data | Slow, suits small data and key exchange |
| Main problem | Getting the key to the other side safely | Proving who owns a public key |
| Examples | AES, ChaCha20 | RSA, elliptic curve (ECC) |

Real protocols combine them. In **TLS**, asymmetric cryptography authenticates the server and agrees on a session key, then symmetric encryption protects the traffic.

- **Key exchange:** Diffie-Hellman lets two parties agree on a secret over an open channel. *Ephemeral* keys give **forward secrecy**: stealing the server's key later does not expose old sessions.
- **Algorithms:** choose current public standards such as AES, SHA-256 and ECC. Avoid DES, RC4, MD5 and SHA-1.
- **Key length:** longer keys resist brute force. Compare lengths only within the same algorithm family: a 256-bit ECC key is roughly as strong as a 3072-bit RSA key.
- **Quantum risk:** NIST published post-quantum standards in 2024. Data that must stay secret for many years is the first reason to plan a move.

## Which key does what?
| You want to | Use |
|---|---|
| Send a secret to Ana | Ana's **public** key to encrypt; Ana decrypts with her private key |
| Sign a message as yourself | Your **private** key |
| Check Ana's signature | Ana's **public** key |

## Public key infrastructure (PKI) and certificates
A **certificate** binds a name to a public key, signed by a **certificate authority (CA)**. Clients trust it if the chain leads to a root they already trust, the **root of trust**.

```flow
Generate key pair
Create certificate signing request (CSR)
CA validates the requester
CA signs the certificate
Install certificate and chain
Monitor and renew before expiry
```

| Item | Meaning |
|---|---|
| **CSR generation** | Sends the public key and name to the CA. The private key never leaves your control. |
| **Third-party** certificate | Signed by a public CA, trusted by browsers. |
| **Self-signed** | Signed by its own key. Encrypts, but nobody vouches for it. Fine in a lab. |
| **Wildcard** | `*.example.com` covers one level of subdomains. Convenient, but one stolen key affects them all. |
| **Certificate revocation list (CRL)** | A signed list of revoked certificates that clients download. |
| **Online Certificate Status Protocol (OCSP)** | Asks about one certificate in real time. With *stapling*, the server supplies the answer itself. |
| **Key escrow** | A trusted party holds a copy of a key so that encrypted data can be recovered. Protect it heavily. |

## Levels of encryption
| Level | Protects | Keep in mind |
|---|---|---|
| Full disk | A lost or stolen device | Data is readable once the system is unlocked |
| Partition / volume | One section of storage | Other partitions stay exposed |
| File | Chosen files, even when moved | Needs good key handling |
| Database | The database files | Administrators may still see the data |
| Record | Single rows or fields, such as a card number | Strongest separation, more complexity |
| Transport/communication | Data moving across a network | Ends where the tunnel ends |

## Hashing, salting and digital signatures
- **Hashing** turns any input into a fixed-length value and cannot be reversed. Use it to check integrity.
- **Salting** adds a unique random value to each password before hashing, so equal passwords have different hashes and precomputed *rainbow tables* are useless.
- For passwords, choose a deliberately slow function such as Argon2, bcrypt or PBKDF2, not plain SHA-256.
- A **digital signature** is a hash signed with a private key. It gives integrity, authentication and non-repudiation, but **not** confidentiality.

## Tools and obfuscation
- **Tools:** a TPM protects keys in one computer, a hardware security module (HSM) protects keys for servers, and a key management system rotates and audits them. A secure enclave does the same job on phones.
- **Obfuscation** hides meaning without strong secrecy: *steganography* hides data inside images, *tokenization* swaps a value for a token, and *masking* shows only part of it.

## Misconceptions
- Encoding such as Base64 is not encryption. Anyone can reverse it.
- The padlock shows an encrypted connection to the named site. It does not show that the site is honest.
- Salts are not secret. Their job is to be unique.

## Learn more
- [Post-quantum cryptography standards (NIST)](https://csrc.nist.gov/projects/post-quantum-cryptography)
- [How it works (Let's Encrypt)](https://letsencrypt.org/how-it-works/)
- [Password Storage Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
