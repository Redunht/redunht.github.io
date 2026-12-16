// Command Center content: the reference and the practice challenges.
// "key" links a reference entry to the simulator's explanation panel.
// Challenge checks use the syntax in assets/js/sim/rules.js.

const ref = (key, name, shell, admin, objective, syntax, description, examples) => ({ key, name, shell, admin, objective, syntax, description, examples });

export const reference = [
  // Command Prompt (most of these programs also run inside PowerShell)
  ref('help', 'help', 'cmd', false, '1.5', 'help', 'Lists the commands this simulator supports.', ['help']),
  ref('cls', 'cls', 'cmd', false, '1.5', 'cls', 'Clears the screen.', ['cls']),
  ref('cd', 'cd', 'cmd', false, '1.5', 'cd [drive:][path]   |   cd ..', 'Shows or changes the current folder. .. means the parent folder.', ['cd \\Reports', 'cd ..']),
  ref('dir', 'dir', 'cmd', false, '1.5', 'dir [path]', 'Lists files and folders.', ['dir', 'dir C:\\Users']),
  ref('md', 'md / mkdir', 'cmd', false, '1.5', 'md path', 'Creates a folder.', ['md C:\\Reports\\backup']),
  ref('rmdir', 'rmdir / rd', 'cmd', false, '1.5', 'rmdir [/s] path', 'Removes a folder. /s also removes its contents.', ['rmdir Archive', 'rmdir /s backup']),
  ref('del', 'del', 'cmd', false, '1.5', 'del file', 'Deletes a file.', ['del notes.txt']),
  ref('type', 'type', 'cmd', false, '1.5', 'type file', 'Displays a text file.', ['type Documents\\notes.txt']),
  ref('copy', 'copy', 'cmd', false, '1.5', 'copy source destination', 'Copies a file.', ['copy Documents\\notes.txt Desktop']),
  ref('ren', 'ren', 'cmd', false, '1.5', 'ren oldname newname', 'Renames a file or folder. The new name has no path.', ['ren notes.txt ticket.txt']),
  ref('robocopy', 'robocopy', 'both', false, '1.5', 'robocopy source destination [/E] [/Z] [/MIR]', 'Robust folder copy. /E includes empty subfolders, /Z is restartable, /MIR mirrors and deletes extra files at the destination.', ['robocopy C:\\Reports D:\\Backup /E']),
  ref('ipconfig', 'ipconfig', 'both', false, '1.5', 'ipconfig [/all | /release | /renew | /flushdns | /displaydns]', 'Shows and manages IP configuration and the DNS cache.', ['ipconfig /all', 'ipconfig /flushdns']),
  ref('ping', 'ping', 'both', false, '1.5', 'ping [-t] [-n count] target', 'Tests reachability and round-trip time with ICMP echo.', ['ping 192.168.1.1', 'ping intranet.corp.local']),
  ref('tracert', 'tracert', 'both', false, '1.5', 'tracert [-d] target', 'Lists each router on the path to a target.', ['tracert 8.8.8.8']),
  ref('pathping', 'pathping', 'both', false, '1.5', 'pathping target', 'Combines tracert and ping to show loss at each hop.', ['pathping 8.8.8.8']),
  ref('netstat', 'netstat', 'both', false, '1.5', 'netstat [-a] [-n] [-o] [-b] [-r]', 'Shows connections and listening ports. -o adds the process ID, -b the program name (elevated).', ['netstat -ano']),
  ref('nslookup', 'nslookup', 'both', false, '1.5', 'nslookup name [server]', 'Queries DNS directly, optionally against a chosen server.', ['nslookup www.example.com', 'nslookup www.example.com 8.8.8.8']),
  ref('net use', 'net use', 'both', false, '1.5', 'net use [X: \\\\server\\share] [/persistent:yes]  |  net use X: /delete', 'Lists, maps and removes network drives.', ['net use T: \\\\fs01\\team']),
  ref('net user', 'net user', 'both', false, '1.5', 'net user [name] [password] [/add | /delete | /active:yes|no]', 'Lists and manages local accounts. Changes need elevation.', ['net user', 'net user temp01 /add', 'net user mchen /active:no']),
  ref('net localgroup', 'net localgroup', 'both', false, '1.5', 'net localgroup [group [user /add | /delete]]', 'Lists groups and manages membership.', ['net localgroup "Remote Desktop Users" mchen /add']),
  ref('net start', 'net start / net stop', 'both', true, '1.5', 'net start service   |   net stop service', 'Starts or stops a service.', ['net stop spooler', 'net start spooler']),
  ref('tasklist', 'tasklist', 'both', false, '1.5', 'tasklist', 'Lists running processes with their PIDs.', ['tasklist']),
  ref('taskkill', 'taskkill', 'both', false, '1.5', 'taskkill /PID id [/F]   |   taskkill /IM name [/F]', 'Ends a process by ID or image name. /F forces it.', ['taskkill /IM notepad.exe /F']),
  ref('sfc', 'sfc', 'both', true, '1.5', 'sfc /scannow | /verifyonly', 'Checks protected system files and repairs them from the component store.', ['sfc /scannow']),
  ref('dism', 'DISM', 'both', true, '1.5', 'DISM /Online /Cleanup-Image /CheckHealth | /ScanHealth | /RestoreHealth', 'Checks and repairs the Windows image. Run before sfc when sfc cannot repair files.', ['DISM /Online /Cleanup-Image /RestoreHealth']),
  ref('chkdsk', 'chkdsk', 'both', true, '1.5', 'chkdsk [drive:] [/f] [/r]', 'Checks a volume. /f fixes file system errors; /r also looks for bad sectors. The system drive is checked at the next restart.', ['chkdsk C: /f']),
  ref('format', 'format', 'both', true, '1.5', 'format X: /fs:ntfs /q', 'Formats a volume and erases its contents.', ['format E: /fs:ntfs /q']),
  ref('diskpart', 'diskpart', 'both', true, '1.5', 'diskpart, then: list disk | select disk n | clean | convert gpt | create partition primary | format fs=ntfs quick | assign letter=e | exit', 'Interactive disk and partition tool. Check which disk is selected before clean.', ['diskpart', 'list disk']),
  ref('shutdown', 'shutdown', 'both', false, '1.5', 'shutdown /r | /s [/t seconds]', 'Restarts (/r) or shuts down (/s).', ['shutdown /r /t 0']),
  ref('bootrec', 'bootrec', 'both', true, '3.1', 'bootrec /fixmbr | /fixboot | /scanos | /rebuildbcd', 'Repairs boot records and the boot configuration from the recovery environment.', ['bootrec /rebuildbcd']),
  ref('bcdboot', 'bcdboot', 'both', true, '3.1', 'bcdboot C:\\Windows', 'Copies boot files and recreates the boot configuration.', ['bcdboot C:\\Windows']),
  ref('gpupdate', 'gpupdate', 'both', false, '1.5', 'gpupdate [/force]', 'Re-applies Group Policy now.', ['gpupdate /force']),
  ref('gpresult', 'gpresult', 'both', false, '1.5', 'gpresult /r | /h report.html', 'Reports which policies applied.', ['gpresult /r']),
  ref('systeminfo', 'systeminfo', 'both', false, '1.5', 'systeminfo', 'Summarises OS, hardware and network details.', ['systeminfo']),
  ref('whoami', 'whoami', 'both', false, '1.5', 'whoami [/groups | /priv]', 'Shows the signed-in account, its groups and privileges.', ['whoami /groups']),
  ref('hostname', 'hostname', 'both', false, '1.5', 'hostname', 'Shows the computer name.', ['hostname']),
  ref('winver', 'winver', 'both', false, '1.5', 'winver', 'Shows the Windows edition, version and build.', ['winver']),
  ref('w32tm', 'w32tm', 'both', true, '3.1', 'w32tm /resync | /query /status', 'Checks and forces time synchronization.', ['w32tm /resync']),
  ref('msconfig', 'msconfig', 'both', false, '1.4', 'msconfig', 'Opens System Configuration (boot options such as Safe boot). It is a graphical tool: practise it on the PBQ desktop.', ['msconfig']),

  // PowerShell cmdlets
  ref('get-help', 'Get-Help', 'ps', false, '4.8', 'Get-Help [cmdlet]', 'Shows help. PowerShell names are Verb-Noun.', ['Get-Help']),
  ref('get-process', 'Get-Process', 'ps', false, '1.5', 'Get-Process [-Name name]', 'Lists processes.', ['Get-Process', 'Get-Process -Name msedge']),
  ref('stop-process', 'Stop-Process', 'ps', false, '1.5', 'Stop-Process (-Id n | -Name name) [-Force]', 'Ends a process.', ['Stop-Process -Name notepad']),
  ref('get-service', 'Get-Service', 'ps', false, '1.5', 'Get-Service [-Name name]', 'Lists services and their status.', ['Get-Service Spooler']),
  ref('start-service', 'Start-Service', 'ps', true, '1.5', 'Start-Service -Name name', 'Starts a service.', ['Start-Service Spooler']),
  ref('stop-service', 'Stop-Service', 'ps', true, '1.5', 'Stop-Service -Name name', 'Stops a service.', ['Stop-Service Spooler']),
  ref('restart-service', 'Restart-Service', 'ps', true, '1.5', 'Restart-Service -Name name', 'Restarts a service.', ['Restart-Service Spooler']),
  ref('get-netipconfiguration', 'Get-NetIPConfiguration', 'ps', false, '1.5', 'Get-NetIPConfiguration', 'Shows address, gateway and DNS per interface.', ['Get-NetIPConfiguration']),
  ref('test-netconnection', 'Test-NetConnection', 'ps', false, '1.5', 'Test-NetConnection -ComputerName host [-Port n]', 'Tests reachability, or a specific TCP port.', ['Test-NetConnection fs01 -Port 445']),
  ref('resolve-dnsname', 'Resolve-DnsName', 'ps', false, '1.5', 'Resolve-DnsName -Name name', 'PowerShell DNS lookup.', ['Resolve-DnsName www.example.com']),
  ref('clear-dnsclientcache', 'Clear-DnsClientCache', 'ps', false, '1.5', 'Clear-DnsClientCache', 'Empties the DNS resolver cache.', ['Clear-DnsClientCache']),
  ref('get-localuser', 'Get-LocalUser', 'ps', false, '1.5', 'Get-LocalUser', 'Lists local accounts.', ['Get-LocalUser']),
  ref('new-localuser', 'New-LocalUser', 'ps', true, '1.5', 'New-LocalUser -Name name -NoPassword', 'Creates a local account.', ['New-LocalUser -Name temp01 -NoPassword']),
  ref('disable-localuser', 'Disable-LocalUser', 'ps', true, '1.5', 'Disable-LocalUser -Name name', 'Disables an account.', ['Disable-LocalUser mchen']),
  ref('enable-localuser', 'Enable-LocalUser', 'ps', true, '1.5', 'Enable-LocalUser -Name name', 'Enables an account.', ['Enable-LocalUser Guest']),
  ref('add-localgroupmember', 'Add-LocalGroupMember', 'ps', true, '1.5', 'Add-LocalGroupMember -Group "name" -Member user', 'Adds a user to a local group.', ['Add-LocalGroupMember -Group "Backup Operators" -Member mchen']),
  ref('get-volume', 'Get-Volume', 'ps', false, '1.5', 'Get-Volume', 'Lists volumes and their health.', ['Get-Volume']),
  ref('get-disk', 'Get-Disk', 'ps', false, '1.5', 'Get-Disk', 'Lists physical disks and partition style.', ['Get-Disk']),
  ref('repair-volume', 'Repair-Volume', 'ps', true, '1.5', 'Repair-Volume -DriveLetter C [-Scan | -SpotFix | -OfflineScanAndFix]', 'Checks or repairs a volume. -Scan only reports problems. The simulator supports -Scan.', ['Repair-Volume -DriveLetter C -Scan']),
  ref('repair-windowsimage', 'Repair-WindowsImage', 'ps', true, '1.5', 'Repair-WindowsImage -Online -RestoreHealth', 'PowerShell equivalent of DISM image repair.', ['Repair-WindowsImage -Online -RestoreHealth'])
];

const task = (id, level, shell, title, prompt, hint, answer, check, explanation, setup) => ({ id, level, shell, title, prompt, hint, answer, check, explanation, setup });
const ran = pattern => ({ ran: pattern });

export const challenges = [
  /* Beginner */
  task('name', 'Beginner', 'cmd', 'Which computer is this?', 'Display the computer name.', 'The command is the word for a host’s name.', 'hostname', ran('^(hostname|systeminfo)'), 'hostname prints only the computer name; systeminfo includes it too.'),
  task('version', 'Beginner', 'cmd', 'Which Windows build?', 'Show the Windows version and build.', 'A short command ending in “ver”.', 'winver', ran('^(winver|ver$|systeminfo)'), 'winver opens the About window; systeminfo and ver also report the build.'),
  task('fullip', 'Beginner', 'cmd', 'Full network details', 'Show the adapter’s DNS server and MAC address.', 'ipconfig on its own does not show them.', 'ipconfig /all', ran('^ipconfig ?/all$'), 'The /all switch adds the host name, MAC address, DHCP and DNS details.'),
  task('gateway', 'Beginner', 'cmd', 'Is the gateway up?', 'Test connectivity to the default gateway, 192.168.1.1.', 'Use ICMP echo.', 'ping 192.168.1.1', ran('^ping\\b.*192\\.168\\.1\\.1$'), 'A reply from the gateway shows the local network path works.'),
  task('flush', 'Beginner', 'cmd', 'Stale DNS', 'A site moved. Clear the DNS resolver cache.', 'An ipconfig switch.', 'ipconfig /flushdns', ran('^ipconfig ?/flushdns$'), '/flushdns discards cached lookups so names are resolved again.'),
  task('list-folder', 'Beginner', 'cmd', 'Look around', 'List the contents of C:\\Reports.', 'The listing command takes a path.', 'dir C:\\Reports', { any: [ran('^dir .*reports'), { all: [ran('^cd .*reports'), ran('^dir$')] }] }, 'dir lists a folder; you can pass a path or change to it first.'),
  task('make-folder', 'Beginner', 'cmd', 'New folder', 'Create C:\\Reports\\Tickets.', 'md or mkdir.', 'md C:\\Reports\\Tickets', { path: 'fs.C:.Reports.Tickets', exists: true }, 'md creates the folder, using either a full path or a relative one.'),
  task('procs', 'Beginner', 'cmd', 'What is running?', 'List the running processes with their IDs.', 'Think “task list”.', 'tasklist', ran('^tasklist'), 'tasklist shows image names, PIDs and memory use.'),
  task('help-ps', 'Beginner', 'ps', 'PowerShell help', 'Ask PowerShell for help.', 'Verb-Noun: get…', 'Get-Help', ran('^(get-help|help)'), 'Get-Help is the starting point for discovering cmdlets.'),
  task('ps-proc', 'Beginner', 'ps', 'Processes, the PowerShell way', 'List processes with a PowerShell cmdlet.', 'Get-…', 'Get-Process', ran('^(get-process|gps|ps)\\b'), 'Get-Process is the cmdlet; gps and ps are aliases.'),

  /* Intermediate */
  task('ports', 'Intermediate', 'cmd', 'Who owns the port?', 'Show all connections and listening ports with numeric addresses and process IDs.', 'Three netstat options.', 'netstat -ano', ran('^netstat [-/](?=[a-z]*a)(?=[a-z]*n)(?=[a-z]*o)[a-z]+$'), '-a all, -n numeric, -o owning process.'),
  task('kill', 'Intermediate', 'cmd', 'Close Notepad', 'End notepad.exe from the command line.', 'taskkill with an image name or PID.', 'taskkill /IM notepad.exe', { path: 'processes', none: { name: 'notepad.exe' } }, 'taskkill accepts /IM name or /PID number; /F forces a stubborn process.'),
  task('trace', 'Intermediate', 'cmd', 'Where does it stop?', 'Show the route to 8.8.8.8.', 'Trace the route.', 'tracert 8.8.8.8', ran('^(tracert|pathping)\\b.*8\\.8\\.8\\.8'), 'tracert lists each hop, which shows where traffic stops.'),
  task('lookup', 'Intermediate', 'cmd', 'Ask DNS', 'Query DNS for www.example.com.', 'name server lookup.', 'nslookup www.example.com', ran('^nslookup www\\.example\\.com'), 'nslookup tests name resolution separately from connectivity.'),
  task('map', 'Intermediate', 'cmd', 'Map a drive', 'Map P: to \\\\fs01\\projects.', 'net use.', 'net use P: \\\\fs01\\projects', { path: 'net.drives.P:', eq: '\\\\fs01\\projects' }, 'net use maps a UNC path to a drive letter.'),
  task('unmap', 'Intermediate', 'cmd', 'Remove a drive', 'Remove the mapped drive Z:.', 'net use has a delete switch.', 'net use Z: /delete', { path: 'net.drives.Z:', exists: false }, '/delete disconnects the mapping.', m => { m.net.drives['Z:'] = '\\\\fs01\\public'; }),
  task('adduser', 'Intermediate', 'cmd', 'Create an account', 'Create a local user named temp01. You will need elevation.', 'Turn on “Run as administrator”, then net user with a switch.', 'net user temp01 /add', { path: 'users[name=temp01].enabled', eq: true }, 'Account changes need an elevated prompt; /add creates the user.'),
  task('disable', 'Intermediate', 'cmd', 'Disable an account', 'Stop mchen from signing in without deleting the account.', 'net user has an active switch.', 'net user mchen /active:no', { path: 'users[name=mchen].enabled', eq: false }, '/active:no disables; /active:yes re-enables.'),
  task('rdp-group', 'Intermediate', 'cmd', 'Allow Remote Desktop', 'Add mchen to Remote Desktop Users.', 'net localgroup, quoting the group name.', 'net localgroup "Remote Desktop Users" mchen /add', { path: 'users[name=mchen].groups', includes: 'Remote Desktop Users' }, 'Group names with spaces must be quoted.'),
  task('gp', 'Intermediate', 'cmd', 'Apply new policy', 'A policy changed on the server. Apply it now.', 'gp…', 'gpupdate /force', ran('^gpupdate'), '/force re-applies all settings, not only changed ones.'),
  task('gpr', 'Intermediate', 'cmd', 'Which policies applied?', 'Show a summary of applied Group Policy.', 'The reporting partner of gpupdate.', 'gpresult /r', ran('^gpresult /r'), 'gpresult /r summarises user and computer policy.'),
  task('copy-tree', 'Intermediate', 'cmd', 'Back up a folder tree', 'Copy C:\\Reports to C:\\ReportsBackup including all subfolders, empty ones too.', 'robocopy with one switch.', 'robocopy C:\\Reports C:\\ReportsBackup /E', { path: 'fs.C:.ReportsBackup.Archive', exists: true }, '/E includes empty subfolders; /S would skip them.'),
  task('restart-spooler', 'Intermediate', 'cmd', 'Restart the print service', 'Stop and then start the Print Spooler.', 'net stop, then net start (elevated).', 'net stop spooler, then net start spooler', { order: ['^net stop (spooler|"print spooler")', '^net start (spooler|"print spooler")'] }, 'Restarting the spooler clears many stuck-queue problems.'),
  task('ps-service', 'Intermediate', 'ps', 'Restart a service in PowerShell', 'Restart the Spooler service with one cmdlet.', 'Verb: Restart. Needs elevation.', 'Restart-Service Spooler', ran('^restart-service (-name )?spooler'), 'Restart-Service stops and starts in one step.'),
  task('ps-port', 'Intermediate', 'ps', 'Test a port', 'Check that fs01 answers on TCP 445.', 'Test-NetConnection has a port parameter.', 'Test-NetConnection fs01 -Port 445', ran('^test-netconnection\\b(?=.*fs01)(?=.*-port 445)'), 'A port test is more useful than ping when a firewall blocks ICMP or one service is down.'),
  task('ps-user', 'Intermediate', 'ps', 'Disable with PowerShell', 'Disable the mchen account.', 'Disable-…', 'Disable-LocalUser mchen', { path: 'users[name=mchen].enabled', eq: false }, 'Disable-LocalUser needs an elevated session.'),

  /* Advanced */
  task('verify', 'Advanced', 'cmd', 'Repair system files', 'Scan and repair protected Windows files.', 'sfc, elevated.', 'sfc /scannow', { all: [{ path: 'health.systemFilesCorrupt', eq: false }, ran('^sfc /scannow')] }, 'sfc replaces damaged system files.', m => { m.health.systemFilesCorrupt = true; }),
  task('dism-sfc', 'Advanced', 'cmd', 'sfc could not fix it', 'The component store is damaged too. Repair it, then repair the files.', 'DISM first, then sfc.', 'DISM /Online /Cleanup-Image /RestoreHealth, then sfc /scannow', { all: [{ path: 'health.systemFilesCorrupt', eq: false }, { order: ['restorehealth', '^sfc /scannow'] }] }, 'DISM restores the source files that sfc copies from.', m => { m.health.systemFilesCorrupt = true; m.health.componentStoreCorrupt = true; }),
  task('disk-errors', 'Advanced', 'cmd', 'Fix file system errors', 'C: has errors. Schedule a repair and restart.', 'chkdsk /f, answer Y, then restart.', 'chkdsk C: /f, then Y, then shutdown /r', { all: [{ path: 'health.diskDirty', eq: false }, ran('^shutdown\\b.*/r')] }, 'The system volume is locked while Windows runs, so chkdsk runs at restart.', m => { m.health.diskDirty = true; }),
  task('boot', 'Advanced', 'cmd', 'Rebuild boot data', 'You are in recovery. Rebuild the boot configuration data.', 'bootrec has a rebuild option. Confirm with Y.', 'bootrec /rebuildbcd, then Y', { path: 'bcd.bcdOk', eq: true }, '/rebuildbcd scans for installations and adds them back to the boot list.', m => { m.bcd.bcdOk = false; }),
  task('diskpart', 'Advanced', 'cmd', 'Prepare a blank disk', 'Use diskpart to give Disk 1 a GPT layout with one NTFS partition lettered E.', 'select disk 1, convert gpt, create partition primary, format fs=ntfs quick, assign letter=e.', 'diskpart → select disk 1 → convert gpt → create partition primary → format fs=ntfs quick → assign letter=e → exit', { all: [{ path: 'disks[id=1].style', eq: 'GPT' }, { path: 'disks[id=1].parts', some: { fs: 'NTFS', letter: 'E' } }] }, 'Always confirm the selected disk before changing it.', m => { m.disks.push({ id: 1, size: 200, style: 'MBR', initialized: true, online: true, parts: [] }); }),
  task('time', 'Advanced', 'cmd', 'Clock skew', 'The clock is wrong. Synchronize it now.', 'w32tm, elevated.', 'w32tm /resync', { path: 'clock.synced', eq: true }, 'Kerberos sign-in depends on accurate time.', m => { m.clock.synced = false; }),
  task('lease', 'Advanced', 'cmd', 'Self-assigned address', 'This PC has a 169.254 address although the DHCP server is back. Get a proper lease.', 'Release, then renew.', 'ipconfig /release, then ipconfig /renew', { path: 'net.adapter.ip', eq: '192.168.1.44' }, 'Releasing and renewing requests a fresh lease.', m => { Object.assign(m.net.adapter, { ip: '169.254.23.8', mask: '255.255.0.0', gateway: '' }); }),
  task('ps-group', 'Advanced', 'ps', 'Create and grant', 'Create a user named auditor1 and add it to Backup Operators.', 'New-LocalUser -NoPassword, then Add-LocalGroupMember.', 'New-LocalUser -Name auditor1 -NoPassword, then Add-LocalGroupMember -Group "Backup Operators" -Member auditor1', { path: 'users[name=auditor1].groups', includes: 'Backup Operators' }, 'PowerShell separates account creation from group membership.'),
  task('ps-image', 'Advanced', 'ps', 'Repair the image in PowerShell', 'Repair the component store using a cmdlet.', 'Repair-WindowsImage with two switches.', 'Repair-WindowsImage -Online -RestoreHealth', { path: 'health.componentStoreCorrupt', eq: false }, 'This is the PowerShell form of DISM /RestoreHealth.', m => { m.health.componentStoreCorrupt = true; })
];
