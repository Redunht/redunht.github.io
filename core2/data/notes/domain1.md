# 1.1 Operating system types and file systems
## The big picture
An operating system (OS) manages hardware, runs applications and controls who can reach which data. A support technician needs to know which platform a device runs, what it can and cannot do, and whether it is still supported.

| OS | Typical devices | What to remember |
|---|---|---|
| Windows | Business and home PCs | The main focus of the exam. Licensed by edition. |
| Linux | Servers, appliances, some desktops | Open source, many distributions (Ubuntu, Fedora, Debian). |
| macOS | Apple computers | Runs only on Apple hardware. |
| ChromeOS | Chromebooks | Browser and cloud centred, simple to manage. |
| iOS / iPadOS | iPhone / iPad | Closed platform, apps come from Apple's App Store (with regional exceptions). |
| Android | Phones and tablets from many makers | Linux kernel; update timing depends on the device maker and carrier. |

## File systems
A file system decides how data is organised on a volume, which limits apply and which security features exist.

| File system | Used by | Key facts |
|---|---|---|
| NTFS | Windows default | Permissions (ACLs), journaling, EFS encryption, compression, quotas, very large files. |
| ReFS | Windows servers and higher-end editions | Built for resilience against corruption and very large volumes. Not a general replacement for the NTFS boot volume. |
| FAT32 | Removable media, old devices | Works almost everywhere, but a single file must be under 4 GB and there are no permissions. |
| exFAT | Flash drives, SD cards | Large files, works on Windows and macOS. No NTFS-style permissions. |
| ext4 | Common Linux default | Journaling, stable general purpose. |
| XFS | Linux servers | Strong with large files and parallel I/O. |
| APFS | macOS, iOS | Designed for SSDs; snapshots and native encryption. |

Worked example: a user must move a 6 GB video between a Windows PC and a Mac on a USB stick. FAT32 fails because of the 4 GB file limit. NTFS is read-only on macOS without extra software. **exFAT** is the right choice.

## Life cycle and compatibility
- **End-of-life (EOL)** means the vendor stops shipping security updates. The device keeps working, which is why EOL systems linger and become a risk.
- Windows 10 reached end of support on 14 October 2025. Extended Security Updates are a temporary paid bridge, not a long-term plan.
- **Update limitations:** hardware may be too old for the next release (for example, Windows 11 requires TPM 2.0 and UEFI Secure Boot capability).
- **Cross-platform compatibility:** check file formats, application availability and file system support before mixing platforms.

## Exam traps
- "The disk is formatted but a 5 GB file will not copy" points to FAT32, not a full disk.
- exFAT is for portability. It is not a secure choice when you need per-user permissions.
- EOL does not mean the computer stops booting. It means new vulnerabilities stay open.

## Learn more
- [Windows 11 hardware requirements (Microsoft Learn)](https://learn.microsoft.com/en-us/windows/whats-new/windows-11-requirements)
- [CompTIA 220-1202 exam objectives](https://lecbyo.files.cmp.optimizely.com/download/cefedfb2b8a511ef809306d06d323538)

# 1.2 OS installation and upgrades
## Choosing how to boot the installer
| Method | When it fits |
|---|---|
| USB flash drive | The usual choice for a single PC. |
| Network boot (PXE) | Many PCs; the firmware pulls a boot image from a server. |
| Internet-based | Cloud reinstall or recovery downloads the OS. |
| External or hot-swappable drive | Larger toolkits, or servers with removable drive bays. |
| Internal partition | A recovery partition shipped with the PC. |
| Multiboot | Two or more operating systems installed side by side, chosen at startup. |

## Types of installation
- **Clean install:** the target partition is wiped. Most reliable result; user data and apps must be backed up and restored.
- **In-place upgrade:** keeps files, apps and most settings. Fastest for the user, but can carry old problems forward.
- **Image deployment:** a prepared reference image is copied to many machines.
- **Remote network installation:** setup files come over the network.
- **Zero-touch deployment:** a new device enrols itself and configures from policy, with no technician at the keyboard.
- **Repair installation:** reinstalls Windows system files while keeping data and apps.
- **Third-party drivers:** if setup cannot see the drive, load the storage or RAID controller driver during installation.

## Partitioning and formatting
| | GPT | MBR |
|---|---|---|
| Firmware | UEFI | Legacy BIOS |
| Maximum disk size | Far beyond 2 TB | 2 TB |
| Partitions | 128 in Windows | 4 primary (or 3 primary plus an extended partition) |
| Resilience | Keeps a backup partition table | Single table |

A **quick format** writes a new empty file table. A **full format** also checks the disk for bad sectors and takes much longer.

## Upgrade checklist
```flow
Back up files and preferences
Check hardware compatibility
Check apps and drivers
Confirm edition upgrade path and licence
Upgrade, then install updates
Verify with the user
```

- Windows releases **feature updates** on a schedule; each has its own support end date (the product life cycle).
- Older applications may need compatibility mode or a vendor update. Very old 32-bit drivers will not load on 64-bit Windows.

## Exam traps
- A 3 TB disk that only shows about 2 TB is initialised as MBR. Converting with the built-in Disk Management tool requires the disk to be empty.
- You cannot upgrade in place from 32-bit to 64-bit Windows. Use a clean install.
- "Keep the user's applications" points to an in-place or repair install, not a clean install.

## Learn more
- [Windows recovery options (Microsoft Support)](https://support.microsoft.com/en-us/windows/experience/backup-recovery/recovery-options-in-windows)
- [Windows 11 hardware requirements (Microsoft Learn)](https://learn.microsoft.com/en-us/windows/whats-new/windows-11-requirements)

# 1.3 Windows editions
## What separates the editions
| Feature | Home | Pro | Pro for Workstations | Enterprise |
|---|---|---|---|---|
| Join an Active Directory domain | No | Yes | Yes | Yes |
| Accept incoming Remote Desktop | No | Yes | Yes | Yes |
| BitLocker management | Device encryption only, on supported hardware | Yes | Yes | Yes |
| Local Group Policy Editor (gpedit.msc) | No | Yes | Yes | Yes |
| Typical licensing | Retail or preinstalled | Retail or volume | Retail or preinstalled | Volume or subscription |

- **Windows 10** editions on the exam: Home, Pro, Pro for Workstations, Enterprise. **Windows 11:** Home, Pro, Enterprise (Pro for Workstations also exists as a product).
- **N editions** ship without Media Player and related media features, to meet European rules.
- **Memory limits (64-bit Windows 10):** Home 128 GB, Pro 2 TB, Pro for Workstations and Enterprise 6 TB. Windows 11 Home is 128 GB and Pro 2 TB.
- A **32-bit** OS can address about 4 GB of RAM in total.

## Domain or workgroup
- **Workgroup:** peer-to-peer. Each PC keeps its own accounts. Fine for a few computers.
- **Domain:** accounts, policies and resources are managed centrally on a domain controller. Needed for Group Policy at scale.

## Upgrades between editions
- An **in-place edition upgrade** (Home to Pro) usually needs only a valid Pro product key.
- Moving *down* an edition requires a clean install.
- Windows 11 is 64-bit only, and needs **UEFI** with Secure Boot capability and **TPM 2.0**.
- The Windows 11 desktop centres the taskbar and Start menu by default; this can be changed in taskbar settings.

## Exam traps
- A user with Windows Home "cannot join the company domain": upgrade to Pro or higher.
- Home can still *connect out* to another PC with Remote Desktop. It cannot *host* a session.
- N editions are not "no network" editions. The difference is media components.

## Learn more
- [Enable Remote Desktop (Microsoft Learn)](https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/remotepc/remote-desktop-allow-access)
- [BitLocker overview (Microsoft Learn)](https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/)

# 1.4 Windows administrative tools
## Task Manager
Open with **Ctrl+Shift+Esc**.
- **Processes:** what is running and what it consumes. End a hung task here.
- **Performance:** live CPU, memory, disk, network and GPU graphs.
- **Startup apps:** enable or disable programs that start at sign-in, with their startup impact.
- **Users:** who is signed in and what each session uses.
- **Services:** quick start and stop of services.

## Management consoles and utilities
| Run command | Tool | Use it to |
|---|---|---|
| `eventvwr.msc` | Event Viewer | Read Application, Security, Setup and System logs. |
| `diskmgmt.msc` | Disk Management | Initialise, partition, format, extend, shrink and assign letters. |
| `taskschd.msc` | Task Scheduler | Run programs or scripts on a trigger. |
| `devmgmt.msc` | Device Manager | Update, roll back, disable or uninstall drivers. |
| `certmgr.msc` | Certificate Manager | Manage the current user's certificates. |
| `lusrmgr.msc` | Local Users and Groups | Manage local accounts (not in Home). |
| `perfmon.msc` | Performance Monitor | Record counters over time. |
| `gpedit.msc` | Local Group Policy Editor | Set local policy (not in Home). |
| `msinfo32` | System Information | Full hardware and software inventory. |
| `resmon` | Resource Monitor | Per-process disk, network and memory detail. |
| `msconfig` | System Configuration | Boot options such as Safe boot, and diagnostic startup. |
| `cleanmgr` | Disk Cleanup | Remove temporary and unneeded files. |
| `dfrgui` | Defragment and Optimize Drives | Defragment hard disks; send TRIM to SSDs. |
| `regedit` | Registry Editor | Edit the registry. Export a backup first. |

## Procedure: investigate a crash with Event Viewer
1. Note the time the problem happened.
2. Open **eventvwr.msc** and go to Windows Logs, then System and Application.
3. Look for **Error** and **Critical** events near that time.
4. Record the source and event ID, then search vendor documentation for them.

## Exam traps
- Device Manager fixes **drivers**; Services fixes **background programs**; Task Manager handles **what is running now**.
- A yellow warning triangle in Device Manager means the device has a problem. A down arrow means it is disabled.
- Defragmenting an SSD is unnecessary. Windows "optimizes" it instead.

## Learn more
- [Windows commands reference: chkdsk (Microsoft Learn)](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/chkdsk)
- [Troubleshooting unexpected restarts and stop codes (Microsoft Support)](https://support.microsoft.com/en-us/windows/experience/performance-optimization/troubleshooting-windows-unexpected-restarts-and-stop-code-errors)

# 1.5 Windows command-line tools
## Working in a command prompt
Add `/?` to almost any command for its help. Some commands need an elevated prompt (**Run as administrator**). Practise all of these safely in the [Windows Command Center](commands.html) page of this site.

## Navigation and files
| Command | Purpose |
|---|---|
| `cd`, `dir` | Change directory, list contents. |
| `md`, `rmdir` | Create and remove folders (`rmdir /s` removes a tree). |
| `robocopy` | Robust copy. `/E` includes subfolders, `/Z` restarts interrupted copies, `/MIR` mirrors and **deletes** extra files at the destination. |

## Network
| Command | Purpose |
|---|---|
| `ipconfig /all` | Addresses, gateway, DNS, DHCP server, MAC address. |
| `ipconfig /release`, `/renew` | Drop and request a DHCP lease. |
| `ipconfig /flushdns` | Clear the DNS resolver cache. |
| `ping` | Is a host reachable, and how long does it take. |
| `tracert` | Each router hop to a destination. |
| `pathping` | Route plus packet loss per hop. |
| `nslookup` | Query DNS directly. |
| `netstat -ano` | Connections, listening ports and owning process IDs. |
| `net use` | Map or remove network drives. |
| `net user` | View or manage local accounts. |

## Disk, system and policy
| Command | Purpose |
|---|---|
| `chkdsk` | Check a volume. `/f` fixes file system errors; `/r` also locates bad sectors. |
| `sfc /scannow` | Verify and repair protected system files. |
| `format` | Format a volume. Destroys data. |
| `diskpart` | Script and manage disks and partitions. |
| `hostname`, `winver`, `whoami` | Computer name, Windows version, current user. |
| `gpupdate /force` | Re-apply Group Policy now. |
| `gpresult /r` | Show which policies applied. |

## A layered network diagnosis
```flow
ipconfig /all (do I have a valid address?)
ping 127.0.0.1 (is the TCP/IP stack working?)
ping the default gateway (is the local network working?)
ping a public IP (is the internet path working?)
nslookup a name (is DNS working?)
```

If pinging an IP address works but names fail, the problem is DNS.

## Exam traps
- `chkdsk` with no switches only reports. It does not repair.
- An IP address starting 169.254 means DHCP failed.
- `sfc` repairs from the local component store. If that store is damaged, repair it first with `DISM /Online /Cleanup-Image /RestoreHealth`, then run `sfc /scannow` again.

## Learn more
- [chkdsk reference (Microsoft Learn)](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/chkdsk)
- [diskpart reference (Microsoft Learn)](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/diskpart)

# 1.6 Windows Settings and Control Panel
## Where settings live
Windows has two front ends: the modern **Settings** app and the older **Control Panel**. Know which tool answers which request.

| Item | Use it to |
|---|---|
| Internet Options | Home page, security zones, certificates, proxy (Connections tab). |
| Devices and Printers | Add printers, set the default, view device properties. |
| Programs and Features | Uninstall or repair programs, turn Windows features on or off. |
| Network and Sharing Center | Adapter status and sharing options. |
| System | Computer name, domain or workgroup, performance and system protection. |
| Windows Defender Firewall | Profiles, allowed apps, advanced rules. |
| Mail | Outlook profiles and accounts. |
| Sound | Playback and recording devices. |
| User Accounts | Account type, credentials, UAC level. |
| Indexing Options | Which locations Windows Search indexes; rebuild a broken index. |
| File Explorer Options | Show hidden files, show or hide known extensions, folder behaviour. |
| Power Options | Power plans, lid and button actions, fast startup. |
| Ease of Access (Accessibility) | Magnifier, Narrator, high contrast, keyboard aids. |

Settings categories include System, Devices, Network and Internet, Personalization, Apps, Accounts, Time and Language, Gaming, Privacy, and Update and Security. Windows 11 groups some of these differently, for example Bluetooth and devices, and Windows Update.

## Power states
| State | What happens | Power used |
|---|---|---|
| Sleep / standby | Session stays in RAM. Resumes in seconds. | Very little |
| Hibernate | Session is written to disk, machine powers off. | None |
| Hybrid sleep | Both: RAM and disk copy. | Very little |
| Fast startup | Shutdown that hibernates the kernel to boot faster. | None |

- **Lid close action** decides what a laptop does when shut.
- **USB selective suspend** powers down idle USB devices; disable it if a device drops out.

## Exam traps
- To see `report.txt.exe` for what it is, turn **off** "Hide extensions for known file types".
- Fast startup can keep a driver problem alive across "shutdowns". **Restart** performs a full kernel boot.
- A laptop that loses work when the battery dies while asleep should use hibernate.

## Learn more
- [Backup, restore and recovery in Windows (Microsoft Support)](https://support.microsoft.com/en-us/windows/experience/backup-recovery/backup-restore-and-recovery-in-windows)

# 1.7 Windows networking on a client
## Joining a network
- **Workgroup or domain:** local accounts versus central management.
- **Shared resources:** folders, printers and file servers.
- **UNC path:** `\\server\share` reaches a share without a drive letter.
- **Mapped drive:** gives a share a letter. Example: `net use Z: \\FS01\Projects /persistent:yes`.

## IP settings
| Setting | Meaning |
|---|---|
| IP address | This computer's address. |
| Subnet mask | Which part of the address is the local network. |
| Default gateway | Router used to leave the local network. |
| DNS server | Turns names into addresses. |

**Dynamic** settings come from DHCP. **Static** settings are typed by hand and suit servers and printers. A wrong gateway allows local access but no internet. A wrong DNS server allows access by IP address but not by name.

## Connection types and profiles
- **Wired**, **wireless**, **WWAN** (cellular) and **VPN**.
- **Public profile:** the computer hides itself; use on untrusted networks.
- **Private profile:** discovery and sharing allowed; use at home or in a trusted office.
- **Metered connection:** tells Windows to hold back large downloads and some sync.
- **Proxy settings:** web traffic goes through an intermediary. A leftover or malicious proxy breaks browsing.
- **Firewall exceptions:** allow a specific app or port rather than turning the firewall off.

## Procedure: configure a static address
1. Settings, then Network and Internet, then the adapter.
2. Edit **IP assignment** and choose Manual.
3. Enter address, mask or prefix length, gateway and DNS.
4. Confirm with `ipconfig /all`, then ping the gateway and a name.

## Exam traps
- Turning off the firewall is almost never the right fix. Create a rule.
- Duplicate static addresses cause intermittent drops for both devices.
- "Can reach `\\192.168.1.10\share` but not `\\FS01\share`" is name resolution.

## Learn more
- [Home network security (CISA)](https://www.cisa.gov/news-events/news/home-network-security)

# 1.8 macOS features and tools
## Installing and removing applications
| File type | What it is |
|---|---|
| `.dmg` | Disk image. Mount it, then drag the app to Applications. |
| `.pkg` | Installer package that runs setup steps. |
| `.app` | The application bundle itself. |

The **App Store** installs and updates vetted apps. To uninstall, drag the app to the Trash or use the vendor's uninstaller.

## Folders
`/Applications` (apps for all users), `/Users` (home folders), `/Library` (shared settings and support files), `/System` (protected OS files), `~/Library` (one user's settings and caches).

## Features and tools
| Tool | Purpose |
|---|---|
| System Settings | Displays, Network, Printers and Scanners, Privacy and Security, Accessibility, Time Machine. |
| Finder | File manager. |
| Dock | App launcher and running apps. |
| Spotlight | Search (Command+Space). |
| Mission Control | Overview of open windows and multiple desktops. |
| Keychain | Stored passwords, keys and certificates. |
| Disk Utility | Format, partition and run First Aid. |
| FileVault | Full disk encryption. Keep the recovery key safe. |
| Time Machine | Versioned backups to external or network storage. |
| Terminal | Command line. |
| Force Quit | Command+Option+Esc ends a frozen app. |

## Accounts, cloud and updates
- The **Apple ID** (now called Apple Account) links iCloud Drive, iMessage and FaceTime.
- **Continuity** lets Apple devices hand off tasks and share a clipboard.
- **Corporate restrictions** are applied with device management.
- Keep the OS patched; **Rapid Security Response** delivers urgent security fixes between full updates. Recent macOS versions call these **Background Security Improvements**; know the exam term too.
- macOS includes built-in protections; some organisations add third-party antivirus.

## Exam traps
- Deleting a `.dmg` after installing does not remove the installed app.
- FileVault protects data at rest; it is not a backup.
- Losing both the password and the FileVault recovery key can mean the data is gone.

## Learn more
- [Protect data with FileVault (Apple)](https://support.apple.com/guide/mac-help/protect-data-on-your-mac-with-filevault-mh11785/mac)
- [Disk Utility User Guide (Apple)](https://support.apple.com/guide/disk-utility/welcome/mac)
- [Disks you can use with Time Machine (Apple)](https://support.apple.com/en-gb/guide/mac-help/mh15139/mac)

# 1.9 Linux features and commands
## File and text commands
| Command | Purpose |
|---|---|
| `ls -l`, `pwd` | List with details, print current directory. |
| `cp`, `mv`, `rm` | Copy, move or rename, delete (`rm -r` for folders; there is no recycle bin). |
| `cat`, `grep`, `find` | Show a file, search inside text, search for files. |
| `nano` | Simple text editor. |
| `man` | Manual pages. |

## Permissions
Each file has read (4), write (2) and execute (1) permissions for **owner**, **group** and **others**.

- `chmod 750 script.sh` gives the owner rwx, the group r-x, others nothing.
- `chown alice:sales report.txt` changes owner and group.

## Administration and network
| Command | Purpose |
|---|---|
| `sudo command` | Run one command with root rights. |
| `su` | Switch user, often to root. |
| `apt`, `dnf` | Package managers (Debian or Ubuntu, Fedora or RHEL). |
| `ps`, `top` | List processes, live view. |
| `df -h`, `du -sh` | Free space per file system, size of a folder. |
| `mount`, `fsck` | Attach a file system, check one (unmounted). |
| `ip a`, `ip r` | Addresses and routes. |
| `ping`, `traceroute`, `dig`, `curl` | Reachability, path, DNS query, fetch a URL. |

## Important files and components
| Item | Role |
|---|---|
| `/etc/passwd` | Account list. |
| `/etc/shadow` | Password hashes, readable by root only. |
| `/etc/hosts` | Local name overrides. |
| `/etc/fstab` | File systems mounted at boot. |
| `/etc/resolv.conf` | DNS servers. |
| Bootloader (GRUB) | Loads the kernel. |
| Kernel | Core of the OS; manages hardware. |
| systemd | Starts and manages services (`systemctl`). |
| root | The all-powerful administrator account. |

## Exam traps
- `apt update` refreshes the package list; `apt upgrade` installs newer versions.
- `chmod 777` is almost never a correct fix.
- Linux names are case sensitive: `Report.txt` and `report.txt` are different files.

## Learn more
- [The Linux command line for beginners (Ubuntu)](https://ubuntu.com/desktop/docs/en/latest/tutorial/the-linux-command-line-for-beginners/)
- [chmod manual page (man7)](https://www.man7.org/linux/man-pages/man1/chmod.1.html)

# 1.10 Installing applications
## Check requirements before installing
| Requirement | Question to ask |
|---|---|
| 32-bit or 64-bit | Does the app match the OS? 64-bit Windows runs most 32-bit apps; 32-bit Windows cannot run 64-bit apps. |
| Graphics | Is integrated graphics enough, or is a dedicated card with enough VRAM needed? |
| CPU and RAM | Meets the minimum, and ideally the recommended level? |
| Storage | Room for the app, its data and updates? |
| Hardware token | Does licensing require a USB security key or dongle? |
| OS compatibility | Supported on this OS version? |

## Distribution methods
- **Physical media** (disc or USB).
- **Mountable ISO:** a disc image that opens as a virtual drive.
- **Downloadable package:** verify the source and, where published, the file hash.
- **Image deployment:** the app is baked into the standard OS image.

## Think about impact
| Impact on | Consider |
|---|---|
| Device | Performance, disk space, conflicts with other software. |
| Network | Bandwidth used by downloads, sync or updates; ports that must be opened. |
| Operations | Training, support load, licensing. |
| Business | Data handling, security review, compliance and cost. |

## A safe rollout
```flow
Confirm business need and licence
Check requirements
Test on a pilot device
Back up or create a restore point
Deploy
Verify and document
```

## Exam traps
- An installer that "will not run" on an older PC may be 64-bit software on a 32-bit OS.
- Free for personal use does not mean free for business use.
- Get software from the vendor or an approved repository, not a search advert.

## Learn more
- [CompTIA 220-1202 exam objectives](https://lecbyo.files.cmp.optimizely.com/download/cefedfb2b8a511ef809306d06d323538)

# 1.11 Cloud-based productivity tools
## What the suite usually includes
Email, cloud storage, word processing, spreadsheets, presentations, instant messaging and videoconferencing, delivered as a subscription (for example Microsoft 365 or Google Workspace).

## Storage and sync
- A **sync client** keeps chosen folders matched between the device and the cloud.
- **Online-only** (on-demand) files appear in the folder but download when opened.
- Sync is **not** a backup by itself: a deletion or ransomware encryption can sync too. Version history and a separate backup still matter.

## Identity and licensing
- **Identity synchronization** copies accounts from an on-premises directory to the cloud directory so users have one sign-in.
- **Licence assignment:** an account needs the right licence for each service. No licence, no mailbox or app.
- **Offboarding:** block sign-in, transfer ownership of files and mail as policy requires, then remove the licence.

## Procedure: a user's files are not syncing
1. Check the sync client icon for errors and confirm the signed-in account.
2. Check connectivity and whether sync is paused (metered connections can pause it).
3. Check free space locally and in the cloud.
4. Look for blocked file names, very long paths or files open in another program.
5. Unlink and relink only after confirming local changes are safe.

## Exam traps
- "New employee can sign in but has no email" points to a missing licence.
- A password change that has not reached the cloud points to identity synchronization.
- Removing a licence can eventually remove access to the data behind it.

## Learn more
- [More than a password: multifactor authentication (CISA)](https://www.cisa.gov/MFA)
