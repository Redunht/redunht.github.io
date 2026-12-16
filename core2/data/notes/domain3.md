# 3.1 Windows OS problems
## A method that works for every fault
```flow
Identify the problem (ask, observe, back up)
Establish a theory of probable cause
Test the theory
Make a plan and implement it
Verify full function and prevent a repeat
Document findings and actions
```
Ask what changed recently: updates, new hardware, new software, moves.

## Symptoms, likely causes and first actions
| Symptom | Likely causes | First actions |
|---|---|---|
| Blue screen (BSOD) | Driver, faulty RAM or disk, recent update | Note the stop code; roll back the driver or uninstall the update; run memory and disk checks. |
| Degraded performance | Startup programs, low disk space, malware, failing disk | Task Manager, Resource Monitor, free space, scan. |
| Boot problems / no OS found | Wrong boot order, USB left in, failed disk, damaged boot files | Check firmware sees the disk, remove media, use Startup Repair. |
| Frequent shutdowns | Overheating, power, failing hardware | Check temperatures, fans, power and System log. |
| Services not starting | Disabled, dependency failed, bad logon account | services.msc, check dependencies and Event Viewer. |
| Applications crashing | Corrupt install, incompatibility, outdated app | Update, repair or reinstall; try compatibility mode; check Application log. |
| Low memory warnings | Too many apps, leak, page file too small | Find the process using memory; add RAM. |
| USB controller resource warnings | Too many devices on one controller | Move devices to another port or controller, use fewer, update drivers. |
| System instability | Corrupt system files, drivers, hardware | SFC and DISM, driver updates, hardware tests. |
| Slow profile load | Large roaming profile, slow network, login scripts | Trim the profile, check the network, test with a new profile. |
| Time drift | Time source unreachable, weak CMOS battery, wrong zone | `w32tm /resync`, check zone, replace battery if time resets at power off. |

## Recovery tools
| Tool | Use when |
|---|---|
| Safe Mode | You need Windows with minimal drivers to remove a bad one. |
| Startup Repair | Windows will not start. |
| Uninstall updates | Trouble began right after an update. |
| System Restore | Return system files and settings to an earlier point (personal files are kept). |
| System Image Recovery | Restore a full earlier image. |
| Reset this PC | Reinstall Windows, keeping or removing personal files. |
| Command Prompt (WinRE) | Run `bootrec`, `bcdboot`, `chkdsk`, `sfc` offline. |

Windows Recovery Environment (WinRE) is reached from installation media, or by interrupting startup repeatedly.

## Boot repair commands
| Command | Repairs |
|---|---|
| `bootrec /fixmbr` | Master boot record (legacy BIOS). |
| `bootrec /fixboot` | Boot sector. |
| `bootrec /rebuildbcd` | Finds installations and rebuilds the boot configuration. |
| `bcdboot C:\Windows` | Recreates boot files, the usual route on UEFI systems. |

## Exam traps
- Choose the **least destructive** fix that solves the problem: repair before reset.
- Kerberos sign-in fails when a computer clock is more than a few minutes off.
- On UEFI systems `bootrec /fixboot` often reports access denied; `bcdboot` is the fix.

## Learn more
- [Use WinRE to troubleshoot startup issues (Microsoft Learn)](https://learn.microsoft.com/en-us/troubleshoot/windows-server/performance/use-winre-to-troubleshoot-startup-issue)
- [Troubleshooting unexpected restarts and stop codes (Microsoft Support)](https://support.microsoft.com/en-us/windows/experience/performance-optimization/troubleshooting-windows-unexpected-restarts-and-stop-code-errors)
- [Resolving blue screen errors (Microsoft Support)](https://support.microsoft.com/en-us/topic/60b01860-58f2-be66-7516-5c45a66ae3c6)
- [Troubleshoot problems updating Windows (Microsoft Support)](https://support.microsoft.com/en-US/Windows/Deployment/Updates-Lifecycle/troubleshoot-problems-updating-windows)

# 3.2 Mobile OS and application problems
## Application problems
| Symptom | Try, in order |
|---|---|
| Will not launch or crashes | Force stop, restart the device, update the app, clear cache (Android), reinstall. |
| Will not close | Swipe it away or force stop; restart. |
| Will not install or update | Check free storage, network, store account and OS version requirement. |
| Slow to respond | Close background apps, free storage, update. |

## Operating system and device problems
| Symptom | Checks |
|---|---|
| OS update fails | Battery or charger, Wi-Fi, free space, device still supported. |
| Short battery life | Battery usage by app, screen brightness, location and background activity, battery health. |
| Random reboots | Recent app or update, Safe Mode, overheating, swollen or failing battery. |
| Wi-Fi problems | Toggle Wi-Fi, forget and rejoin the network, reset network settings. |
| Bluetooth problems | Range, charge, remove the pairing and pair again. |
| NFC fails | NFC enabled, case or metal interfering, payment app set up. |
| Screen will not rotate | Rotation lock off, app supports landscape, sensor test. |

## Least destructive first
```flow
Restart
Update app and OS
Clear cache or force stop
Remove and reinstall the app
Reset network or all settings
Back up, then factory reset
```

## Exam traps
- A factory reset is the **last** step, after backup.
- Clearing **data** (not just cache) signs the user out and may delete local app content.
- A swollen battery is a safety hazard: stop using and charging the device.

## Learn more
- [Google Play Protect (Google)](https://support.google.com/android/answer/2812853)

# 3.3 Mobile security problems
## Sources of risk
- **Unofficial app stores and sideloading:** apps skip normal review.
- **Developer mode:** unlocks debugging features attackers can abuse.
- **Root access or jailbreak:** removes built-in protections.
- **Application spoofing:** a copy that imitates a real app.
- **Unauthorised or malicious apps** already installed.

## Symptoms
| Symptom | Possible meaning |
|---|---|
| High network traffic or data-limit alerts | An app is sending data or downloading ads. |
| Slow response, overheating | Background malware or miner. |
| Limited or no connectivity | Malicious VPN profile or proxy. |
| Many adverts | Adware. |
| Fake security warnings | Scareware trying to get an install or payment. |
| Apps behave oddly, unknown apps appear | Compromise. |
| Personal files or data leaked | Excess permissions or spyware. |

## Response
```flow
Disconnect from the network if needed
Review recent apps, permissions, profiles and device admins
Run the platform's malware scan
Remove the bad app (use Safe Mode if it resists)
Update the OS, change passwords from a clean device
Factory reset and restore from a clean backup if it persists
```

## Exam traps
- A jailbroken or rooted device usually violates company policy and should be removed from access until restored.
- A browser pop-up saying "your phone is infected" is usually the attack itself; do not tap its button.

## Learn more
- [Remove malware or unsafe software on Android (Google)](https://support.google.com/accounts/answer/9924802)

# 3.4 PC security problems
## Common symptoms
| Symptom | What to check |
|---|---|
| Cannot access the network | Changed proxy or DNS settings, edited hosts file, firewall rules. |
| Desktop alerts / fake antivirus warnings | Rogue security software; do not call numbers or pay. |
| Missing, renamed or unreadable files | Ransomware or destructive malware; disconnect immediately. |
| Unwanted notifications | Browser notification permissions, adware. |
| Windows Update fails | Malware blocking services, corrupted update cache. |
| Pop-ups, redirects, slow browser | Extensions, PUPs, hijacked settings. |
| Certificate warnings | Wrong date and time, expired certificate, interception, fake site. |

## Investigation steps
1. Disconnect if data loss or spread is possible.
2. Record what the user saw, with screenshots.
3. Check startup items, services, installed programs, extensions, proxy and hosts file.
4. Scan with updated tools, and offline if needed.
5. Follow the malware removal procedure and restore files from backup.

## Exam traps
- For ransomware, **isolating the machine** comes before cleanup.
- Certificate errors on every site usually mean the clock is wrong or something is intercepting traffic.
- Redirection that affects one PC but not others points to that PC's hosts file, proxy or extensions, not the website.

## Learn more
- [Remove unwanted ads, pop-ups and malware in Chrome (Google)](https://support.google.com/chrome/answer/2765944)
- [Incident response recommendations (NIST SP 800-61r3)](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-61r3.pdf)
