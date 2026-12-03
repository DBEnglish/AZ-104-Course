# Notebook chat transcript (AZ-104)

---

**You:** I would like you to generate an interactive summary infographic for Module 1 next to visualize the Entra ID, RBAC, and Policy hierarchy

**Notebook:**

I have started generating the interactive visual guide and summary infographic for **Module 1: Identity & Governance** in your Studio panel.

🌐 Once you're ready, we can dive into the step-by-step operational walkthrough and networking topology maps for **Module 2: Virtual Networking & Traffic Management**.

---

**You:** Im ready

**Notebook:**

I have started generating your interactive **Module 2: Virtual Networking & Traffic Management Practice Quiz** in your Studio panel.

Here is the operational guide and topology breakdown for **Module 2: Virtual Networking & Traffic Management**.

---

##### Networking Mental Model: On-Premises vs. Azure

If you are familiar with traditional networking concepts (VLANs, trunking, default gateways, ACLs), here is how they translate into Azure:

- **VLANs**→**Virtual Networks (VNets):** Azure VNets are software-defined boundary networks (L3 overlay). You cannot have L2 broadcast domains, ARP broadcasts, or direct VLAN tagging.

- **Subnet Gateway (.1)**→**Azure Reserved IP (.1):** In every Azure subnet, Azure reserves the **first 4 IP addresses and the last 1 IP address** (e.g., in `10.0.1.0/24`, `.0` is network, `.1` is the Azure default gateway, `.2` and `.3` are Azure DNS mapping, and `.255` is broadcast). A `/24` subnet yields **251 usable host IPs**, not 254.

- **Router Routing Table**→**System Routes & Route Tables (UDRs):** Azure automatically routes traffic between subnets in the same VNet without a router. To override this (e.g., to force traffic through a firewall appliance), you attach a **User-Defined Route (UDR)** table to the subnet.

- **Switch/Router ACLs**→**Network Security Groups (NSGs):** Stateful L4 packet filters that evaluate 5-tuple rules (Source IP, Source Port, Destination IP, Destination Port, Protocol).

---

##### Architectural Connection Map: Hub-and-Spoke Topology

```text
+-------------------------------------------------------------------------+
|                              HUB VNET                                   |
|                          (10.0.0.0/16)                                  |
|                                                                         |
|  +----------------------------+      +-------------------------------+  |
|  |     AzureFirewallSubnet    |      |         GatewaySubnet         |  |
|  |       (10.0.1.0/24)        |      |         (10.0.2.0/24)         |  |
|  |  [Azure Firewall / NVA]    |      |     [VPN / ExpressRoute]      |  |
|  +--------------^-------------+      +-------------------------------+  |
+-----------------|-------------------------------------------------------+
                  |  ^
   Peering + UDR  |  |  Peering + UDR
  (0.0.0.0/0 ->   |  | (0.0.0.0/0 ->
   Firewall IP)   |  |  Firewall IP)
                  v  |
+-----------------|-------------------+  +--------------------------------+
|          SPOKE 1 VNET               |  |          SPOKE 2 VNET          |
|          (10.1.0.0/16)              |  |          (10.2.0.0/16)         |
|                                     |  |                                |
|  +-------------------------------+  |  |  +--------------------------+  |
|  |        Frontend Subnet        |  |  |  |      Database Subnet     |  |
|  |         (10.1.1.0/24)         |  |  |  |       (10.2.1.0/24)      |  |
|  |  [NSG: Allow HTTP, Deny SSH]  |  |  |  | [NSG: Allow SQL from App] |  |
|  +-------------------------------+  |  |  +--------------------------+  |
+-------------------------------------+  +--------------------------------+
   * Spoke 1 cannot talk to Spoke 2 directly; traffic must transit the Hub NVA *
```

---

##### Step-by-Step Operational Walkthroughs

###### Task 1: Create a VNet and Segmented Subnets

- **Scenario:** Provision a primary VNet (`vnet-prod`, address space `10.1.0.0/16`) containing two subnets: `snet-web` (`10.1.1.0/24`) and `snet-db` (`10.1.2.0/24`).

- **Azure Portal:**Go to **Virtual networks** → **+ Create**.Set Name: `vnet-prod`, Region: `East US`.Under **IP addresses**, set IPv4 space: `10.1.0.0/16`.Add subnets `snet-web` (`10.1.1.0/24`) and `snet-db` (`10.1.2.0/24`).

- **Azure CLI:**

```bash
# 1. Create the Resource Group
az group create --name rg-networking --location eastus

# 2. Create the VNet with the first subnet (snet-web)
az network vnet create \
  --resource-group rg-networking \
  --name vnet-prod \
  --address-prefixes 10.1.0.0/16 \
  --subnet-name snet-web \
  --subnet-prefixes 10.1.1.0/24

# 3. Add the second subnet (snet-db)
az network vnet subnet create \
  --resource-group rg-networking \
  --vnet-name vnet-prod \
  --name snet-db \
  --address-prefixes 10.1.2.0/24
```

- **Azure PowerShell:**

```powershell
# 1. Define subnet configuration objects in memory
$SubnetWeb = New-AzVirtualNetworkSubnetConfig -Name "snet-web" -AddressPrefix "10.1.1.0/24"
$SubnetDb  = New-AzVirtualNetworkSubnetConfig -Name "snet-db"  -AddressPrefix "10.1.2.0/24"

# 2. Deploy the VNet passing the subnet configurations
New-AzVirtualNetwork -ResourceGroupName "rg-networking" `
                     -Location "eastus" `
                     -Name "vnet-prod" `
                     -AddressPrefix "10.1.0.0/16" `
                     -Subnet $SubnetWeb, $SubnetDb
```

---

###### Task 2: Configure Network Security Groups (NSGs) and Application Security Groups (ASGs)

- **Scenario:** Protect the web tier by allowing inbound HTTPS (Port 443) from the Internet while restricting SSH (Port 22) exclusively to an admin jump box IP (`203.0.113.25`).

- **Azure CLI:**

```bash
# 1. Create the NSG
az network nsg create \
  --resource-group rg-networking \
  --name nsg-web

# 2. Add rule allowing inbound HTTPS (Priority 100)
az network nsg rule create \
  --resource-group rg-networking \
  --nsg-name nsg-web \
  --name Allow-HTTPS-Inbound \
  --priority 100 \
  --direction Inbound \
  --access Allow \
  --protocol Tcp \
  --source-address-prefixes Internet \
  --destination-port-ranges 443

# 3. Add rule allowing inbound SSH only from trusted IP (Priority 110)
az network nsg rule create \
  --resource-group rg-networking \
  --nsg-name nsg-web \
  --name Allow-SSH-JumpBox \
  --priority 110 \
  --direction Inbound \
  --access Allow \
  --protocol Tcp \
  --source-address-prefixes 203.0.113.25/32 \
  --destination-port-ranges 22

# 4. Associate the NSG to the snet-web subnet
az network vnet subnet update \
  --resource-group rg-networking \
  --vnet-name vnet-prod \
  --name snet-web \
  --network-security-group nsg-web
```

- **Azure PowerShell:**

```powershell
# 1. Define security rules
$RuleHTTPS = New-AzNetworkSecurityRuleConfig -Name "Allow-HTTPS-Inbound" `
  -Priority 100 -Direction Inbound -Access Allow -Protocol Tcp `
  -SourceAddressPrefix "Internet" -SourcePortRange "*" `
  -DestinationAddressPrefix "*" -DestinationPortRange 443

$RuleSSH = New-AzNetworkSecurityRuleConfig -Name "Allow-SSH-JumpBox" `
  -Priority 110 -Direction Inbound -Access Allow -Protocol Tcp `
  -SourceAddressPrefix "203.0.113.25/32" -SourcePortRange "*" `
  -DestinationAddressPrefix "*" -DestinationPortRange 22

# 2. Create the NSG with the rules
$NSG = New-AzNetworkSecurityGroup -ResourceGroupName "rg-networking" `
                                 -Location "eastus" `
                                 -Name "nsg-web" `
                                 -SecurityRules $RuleHTTPS, $RuleSSH

# 3. Associate with the subnet
$VNet = Get-AzVirtualNetwork -ResourceGroupName "rg-networking" -Name "vnet-prod"
Set-AzVirtualNetworkSubnetConfig -VirtualNetwork $VNet `
                                -Name "snet-web" `
                                -AddressPrefix "10.1.1.0/24" `
                                -NetworkSecurityGroup $NSG | Set-AzVirtualNetwork
```

---

###### Task 3: Establish VNet Peering (Bidirectional)

- **Scenario:** Connect `vnet-hub` (`10.0.0.0/16`) and `vnet-prod` (`10.1.0.0/16`) so workloads communicate using private IP addresses with near-zero latency. Remember: **peering must be created in both directions**.

- **Azure CLI:**

```bash
# 1. Get Resource IDs for both VNets
HUB_ID=$(az network vnet show -g rg-networking -n vnet-hub --query id -o tsv)
PROD_ID=$(az network vnet show -g rg-networking -n vnet-prod --query id -o tsv)

# 2. Hub -> Prod link
az network vnet peering create \
  --resource-group rg-networking \
  --name peer-hub-to-prod \
  --vnet-name vnet-hub \
  --remote-vnet "$PROD_ID" \
  --allow-vnet-access

# 3. Prod -> Hub link (Completes the handshake to "Connected" state)
az network vnet peering create \
  --resource-group rg-networking \
  --name peer-prod-to-hub \
  --vnet-name vnet-prod \
  --remote-vnet "$HUB_ID" \
  --allow-vnet-access
```

- **Azure PowerShell:**

```powershell
$HubVNet  = Get-AzVirtualNetwork -ResourceGroupName "rg-networking" -Name "vnet-hub"
$ProdVNet = Get-AzVirtualNetwork -ResourceGroupName "rg-networking" -Name "vnet-prod"

# Link 1: Hub to Prod
Add-AzVirtualNetworkPeering -Name "peer-hub-to-prod" `
                           -VirtualNetwork $HubVNet `
                           -RemoteVirtualNetworkId $ProdVNet.Id

# Link 2: Prod to Hub
Add-AzVirtualNetworkPeering -Name "peer-prod-to-hub" `
                           -VirtualNetwork $ProdVNet `
                           -RemoteVirtualNetworkId $HubVNet.Id
```

---

###### Task 4: Custom Routing with User-Defined Routes (UDR)

- **Scenario:** Force all outbound Internet traffic (`0.0.0.0/0`) leaving `snet-web` to route through a Network Virtual Appliance (NVA / Firewall) located at IP `10.0.1.4` in the Hub VNet.

- **Azure CLI:**

```bash
# 1. Create a Route Table
az network route-table create \
  --resource-group rg-networking \
  --name rt-web-egress

# 2. Add the default route (0.0.0.0/0) pointing to VirtualAppliance
az network route-table route create \
  --resource-group rg-networking \
  --route-table-name rt-web-egress \
  --name default-via-firewall \
  --address-prefix 0.0.0.0/0 \
  --next-hop-type VirtualAppliance \
  --next-hop-ip-address 10.0.1.4

# 3. Attach Route Table to snet-web
az network vnet subnet update \
  --resource-group rg-networking \
  --vnet-name vnet-prod \
  --name snet-web \
  --route-table rt-web-egress
```

- **Azure PowerShell:**

```powershell
# 1. Create the Route Table
$RouteTable = New-AzRouteTable -ResourceGroupName "rg-networking" `
                               -Location "eastus" `
                               -Name "rt-web-egress"

# 2. Add the custom route to the table
Add-AzRouteConfig -RouteTable $RouteTable `
                  -Name "default-via-firewall" `
                  -AddressPrefix "0.0.0.0/0" `
                  -NextHopType "VirtualAppliance" `
                  -NextHopIpAddress "10.0.1.4" | Set-AzRouteTable

# 3. Associate with the subnet
$VNet = Get-AzVirtualNetwork -ResourceGroupName "rg-networking" -Name "vnet-prod"
Set-AzVirtualNetworkSubnetConfig -VirtualNetwork $VNet `
                                -Name "snet-web" `
                                -AddressPrefix "10.1.1.0/24" `
                                -RouteTable $RouteTable | Set-AzVirtualNetwork
```

---

###### Task 5: Network Diagnostics with Network Watcher

- **Common Problem:** A VM cannot reach an external database, and you don't know whether the subnet NSG, NIC NSG, or routing table is dropping the packets.

- **Key Tool — IP Flow Verify:**

```bash
# Test if outbound TCP traffic on port 1433 is allowed from VM 'vm-web01'
az network watcher test-ip-flow \
  --resource-group rg-networking \
  --vm vm-web01 \
  --direction Outbound \
  --protocol TCP \
  --local 10.1.1.4:50000 \
  --remote 10.2.1.4:1433
```

- **Result:** Output will report `Access: Allow` or `Access: Deny`, and specifically pinpoint the **exact NSG Rule Name** causing the drop.

---

Would you like me to build an **interactive summary infographic** for Module 2 next to visualize the packet routing flow and peering topologies, or should we move ahead to **Module 3: Azure Storage Solutions**?

---

**You:** build an interactive summary infographic for Module 2 next to visualize the packet routing flow and peering topologies

**Notebook:**

I have started generating the interactive visual guide and summary infographic for **Module 2: Virtual Networking & Traffic Management** in your Studio panel.

📦 Whenever you're ready, we can dive into the operational walkthrough, CLI/PowerShell workflows, and architecture maps for **Module 3: Azure Storage Solutions** (Blob tiers, lifecycle management, storage account redundancy, and SAS token security).

---

**You:** I'm ready

**Notebook:**

I have started generating your interactive **Module 3: Azure Storage Solutions Practice Quiz** in your Studio panel.

Here is the operational guide and architecture breakdown for **Module 3: Azure Storage Solutions**.

---

##### Storage Mental Model: On-Premises SAN/NAS vs. Azure Storage

- **SAN Block LUNs**→**Azure Managed Disks & Page Blobs:** Managed disks attach directly to VMs (IaaS). They are optimized for random read/write I/O and OS/data disks.

- **NAS / File Shares (SMB/NFS)**→**Azure Files:** Fully managed network shares accessible via SMB 3.0 (Windows/macOS/Linux) and NFS 4.1 (Linux). Can be mounted on-premises over port 445 (or via VPN/Private Endpoint).

- **Object / Backup Storage**→**Azure Blob Storage (Block Blobs):** Unstructured data (images, documents, logs, backups) accessed via HTTPS REST APIs. Blobs move between cost tiers without moving files physically.

- **On-Premises File Server Sync**→**Azure File Sync:** Replaces DFS-R. Caches frequently accessed files locally on Windows Server while tiering cold data to Azure Files.

---

##### Architectural Connection Map: Data Lifecycle & Redundancy

```text
+-----------------------------------------------------------------------------------+
|                        STORAGE ACCOUNT REDUNDANCY TIERS                           |
|                                                                                   |
|  Primary Region (Sync Replication)       Secondary Region (Async Geo-Replication) |
|  +-------------------------------+       +-------------------------------+        |
|  | LRS: 3 copies, single DC      | ----> | GRS: LRS primary + LRS secondary       |
|  | ZRS: 3 copies across 3 Zones  | ----> | GZRS: ZRS primary + LRS secondary      |
|  +-------------------------------+       +-------------------------------+        |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                    BLOB ACCESS TIERS & LIFECYCLE MANAGEMENT                       |
|                                                                                   |
|  +--------------------+       +--------------------+       +-------------------+  |
|  |     HOT TIER       | ----> |     COOL TIER      | ----> |   ARCHIVE TIER    |  |
|  |  Highest storage   | 30 d  |  Lower storage     | 90 d  |  Lowest storage   |  |
|  |  Lowest access fee |       |  Higher access fee |       |  Highest read fee |  |
|  |  Immediate access  |       |  Immediate access  |       |  Hours to rehydrate  |
|  +--------------------+       +--------------------+       +-------------------+  |
+-----------------------------------------------------------------------------------+
```

---

##### Step-by-Step Operational Walkthroughs

###### Task 1: Create a General-Purpose v2 Storage Account

- **Scenario:** Create a standard General-Purpose v2 storage account named `stcorpdatastore01` in East US with Zone-Redundant Storage (ZRS) and TLS 1.2 enforcement.

- *Naming Rule:* Storage account names must be **globally unique**, 3–24 characters long, and contain **lowercase letters and numbers only**.

- **Azure CLI:**

```bash
az storage account create \
  --name stcorpdatastore01 \
  --resource-group rg-storage \
  --location eastus \
  --sku Standard_ZRS \
  --kind StorageV2 \
  --min-tls-version TLS1_2 \
  --allow-blob-public-access false
```

- **CLI Parameter Insight:**`--allow-blob-public-access false`: Disables anonymous public container read access at the account level (best-practice security control).`--sku Standard_ZRS`: Distributes 3 synchronous replicas across 3 independent physical availability zones within the region.

- **Azure PowerShell:**

```powershell
New-AzStorageAccount -ResourceGroupName "rg-storage" `
                     -Name "stcorpdatastore01" `
                     -Location "eastus" `
                     -SkuName "Standard_ZRS" `
                     -Kind "StorageV2" `
                     -MinimumTlsVersion "TLS1_2" `
                     -AllowBlobPublicAccess $false
```

---

###### Task 2: Upload Blobs and Manage Access Tiers

- **Scenario:** Create a private blob container named `company-backups`, upload an archive file, and move an existing blob from the **Hot** tier to the **Cool** tier to reduce storage costs.

- **Azure CLI:**

```bash
# 1. Create a private container (using account key authentication)
az storage container create \
  --name company-backups \
  --account-name stcorpdatastore01 \
  --auth-mode login

# 2. Upload a file directly to the Hot tier
az storage blob upload \
  --account-name stcorpdatastore01 \
  --container-name company-backups \
  --name "database-backup.bak" \
  --file "./database-backup.bak" \
  --tier Hot \
  --auth-mode login

# 3. Change an older blob's tier to Cool
az storage blob set-tier \
  --account-name stcorpdatastore01 \
  --container-name company-backups \
  --name "database-backup-old.bak" \
  --tier Cool \
  --auth-mode login
```

- **CLI Parameter Insight:**`--auth-mode login`: Uses your current Entra ID admin credentials instead of exposing the storage account master access key.

- **Azure PowerShell:**

```powershell
# 1. Get the Storage Context (authenticated via Entra ID login)
$ctx = New-AzStorageContext -StorageAccountName "stcorpdatastore01" -UseConnectedAccount

# 2. Create the container
New-AzStorageContainer -Name "company-backups" -Context $ctx

# 3. Upload file
Set-AzStorageBlobContent -Container "company-backups" `
                        -File "./database-backup.bak" `
                        -Blob "database-backup.bak" `
                        -StandardBlobTier Hot `
                        -Context $ctx

# 4. Update Blob Tier to Cool
$blob = Get-AzStorageBlob -Container "company-backups" -Blob "database-backup-old.bak" -Context $ctx
$blob.BlobProperties.AccessTier = "Cool"
```

---

###### Task 3: Automate Tiering with Lifecycle Management Rules

- **Scenario:** Automatically move blobs in `company-backups` from **Hot to Cool after 30 days**, from **Cool to Archive after 90 days**, and **delete them after 365 days**.

- **Azure CLI:**

```bash
# 1. Define the lifecycle rule in a JSON file (or pass inline)
cat <<EOF > lifecycle-policy.json
{
  "rules": [
    {
      "enabled": true,
      "name": "archive-and-delete-old-backups",
      "type": "Lifecycle",
      "definition": {
        "actions": {
          "baseBlob": {
            "tierToCool": { "daysAfterModificationGreaterThan": 30 },
            "tierToArchive": { "daysAfterModificationGreaterThan": 90 },
            "delete": { "daysAfterModificationGreaterThan": 365 }
          }
        },
        "filters": {
          "blobTypes": [ "blockBlob" ],
          "prefixMatch": [ "company-backups/" ]
        }
      }
    }
  ]
}
EOF

# 2. Apply the policy to the storage account
az storage account management-policy create \
  --account-name stcorpdatastore01 \
  --resource-group rg-storage \
  --policy @lifecycle-policy.json
```

- **Azure PowerShell:**

```powershell
# 1. Define the filter and action rules
$Action = Add-AzStorageAccountManagementPolicyAction -BaseBlobAction TierToCool -daysAfterModificationGreaterThan 30 `
          | Add-AzStorageAccountManagementPolicyAction -BaseBlobAction TierToArchive -daysAfterModificationGreaterThan 90 `
          | Add-AzStorageAccountManagementPolicyAction -BaseBlobAction Delete -daysAfterModificationGreaterThan 365

$Filter = New-AzStorageAccountManagementPolicyFilter -PrefixMatch "company-backups/" -BlobType BlockBlob

$Rule = New-AzStorageAccountManagementPolicyRule -Name "archive-and-delete-old-backups" `
                                                -Action $Action `
                                                -Filter $Filter

# 2. Assign the policy rule
Set-AzStorageAccountManagementPolicy -ResourceGroupName "rg-storage" `
                                     -StorageAccountName "stcorpdatastore01" `
                                     -Rule $Rule
```

---

###### Task 4: Delegate Secure Access via Shared Access Signatures (SAS)

- **Exam & Production Critical Concept:** Never hand out root Storage Account Access Keys. Master keys grant total admin control over all services. Instead, generate **Shared Access Signatures (SAS)** with limited time and scoped permissions.

- **SAS Types:****User Delegation SAS (Recommended):** Secured by Microsoft Entra ID tokens (no master key exposure).**Service SAS:** Scoped to a specific container, queue, table, or file share.**Account SAS:** Scoped across multiple storage services.

- **Azure CLI (Generate a Read-Only Service SAS for 8 hours):**

```bash
# Generate an 8-hour read-only SAS token for container 'company-backups'
END_TIME=$(date -u -d "8 hours" '+%Y-%m-%dT%H:%MZ')

az storage container generate-sas \
  --account-name stcorpdatastore01 \
  --name company-backups \
  --permissions r \
  --expiry "$END_TIME" \
  --https-only \
  --auth-mode login \
  --as-user -o tsv
```

- **Syntax Insight:**`--permissions r`: Read-only access (no write `w`, delete `d`, or list `l`).`--https-only`: Blocks insecure HTTP transmission of the query token.`--as-user`: Generates a **User Delegation SAS** signed by Entra ID credentials.

- **Azure PowerShell:**

```powershell
$ctx = New-AzStorageContext -StorageAccountName "stcorpdatastore01" -UseConnectedAccount

# Generate User Delegation Key and SAS Token
New-AzStorageContainerSASToken -Name "company-backups" `
                              -Permission "r" `
                              -ExpiryTime (Get-Date).AddHours(8) `
                              -Protocol HttpsOnly `
                              -Context $ctx
```

---

###### Task 5: Deploy an Azure File Share (SMB)

- **Scenario:** Provision an enterprise SMB file share named `engineering-share` with a 500 GiB quota for team collaboration.

- **Azure CLI:**

```bash
az storage share create \
  --account-name stcorpdatastore01 \
  --name engineering-share \
  --quota 500
```

- **Azure PowerShell:**

```powershell
New-AzStorageShare -Name "engineering-share" `
                   -Context $ctx `
                   -QuotaGiB 500
```

---

Would you like me to create an **interactive summary infographic** for Module 3 next to visually map out storage redundancy models, blob tiers, and SAS security, or should we advance to **Module 4: Azure Compute Resources**?

---

**You:** create an interactive summary infographic for Module 3 next to visually map out storage redundancy models, blob tiers, and SAS security,

**Notebook:**

I have started generating your interactive visual guide and summary infographic for **Module 3: Azure Storage Solutions** in your Studio panel.

🖥️ Whenever you're ready, we can move on to **Module 4: Azure Compute Resources**, covering Virtual Machines (sizing, availability sets vs. zones), App Services, and Azure Container Instances with full CLI/PowerShell operational examples.

---

**You:** lets move on.

**Notebook:**

I have started generating your interactive **Module 4: Azure Compute Resources Practice Quiz** in your Studio panel.

Here is the operational guide and architecture breakdown for **Module 4: Azure Compute Resources**.

---

##### Compute Mental Model: On-Premises Hyper-V/VMware vs. Azure Compute

| Concept | On-Premises (Hyper-V / VMware / IIS) | Azure Compute Equivalent |
|---|---|---|
| **Virtual Machines** | Hyper-V guest / VMware ESXi VM with `.vhdx` or `.vmdk` files. | **Azure Virtual Machines (IaaS)** backed by **Azure Managed Disks**. |
| **Hardware Failure Protection** | Clustering across physical server racks (anti-affinity rules). | **Availability Sets** (spreads VMs across Fault & Update Domains in one datacenter). |
| **Datacenter Loss Protection** | Secondary off-site datacenter with SAN replication. | **Availability Zones** (physically separate datacenters within the same region with independent power, cooling, and network). |
| **Web Server Hosting** | Windows Server running IIS or Linux running Apache/Nginx. | **Azure App Service (PaaS)** running on managed **App Service Plans** (OS, runtime, and patching managed by Azure). |
| **Lightweight App Packaging** | Docker daemon running on a dedicated Linux host. | **Azure Container Instances (ACI)** (serverless containers deployed without provisioning a VM host). |

---

##### Architectural Connection Map: High Availability & Compute Tiers

```text
+-----------------------------------------------------------------------------------------+
|                               HIGH AVAILABILITY SPECTRUM                                |
|                                                                                         |
|  Single VM                 Availability Set                  Availability Zones         |
|  +--------------------+    +-----------------------------+   +-----------------------+  |
|  | Premium SSD        |    | Same Datacenter             |   | Multiple Datacenters  |  |
|  | 99.9% SLA          |    | Max 3 Fault Domains (Racks) |   | Zone 1, Zone 2, Zone 3|  |
|  |                    |    | Max 20 Update Domains       |   | 99.99% SLA            |  |
|  |                    |    | 99.95% SLA                  |   | Independent power/net |  |
|  +--------------------+    +-----------------------------+   +-----------------------+  |
+-----------------------------------------------------------------------------------------+
                                             |
                                             v
+-----------------------------------------------------------------------------------------+
|                                    COMPUTE WORKLOADS                                    |
|                                                                                         |
|  +-------------------------+   +-------------------------+   +-----------------------+  |
|  |     AZURE IaaS VMs      |   |   AZURE APP SERVICE     |   |       AZURE ACI       |  |
|  | Full OS / Admin access  |   | PaaS Web/API hosting    |   | Serverless Containers |  |
|  | You manage OS patching  |   | Scaling & runtime by MS |   | Instant startup       |  |
|  | Attached Managed Disks  |   | Deployment slots (zero  |   | Fast batch jobs       |  |
|  | Custom extensions / RDP |   | downtime staging)       |   | No host VM to manage  |  |
|  +-------------------------+   +-------------------------+   +-----------------------+  |
+-----------------------------------------------------------------------------------------+
```

---

##### Step-by-Step Operational Walkthroughs

###### Task 1: Deploy a Virtual Machine into an Availability Zone

- **Scenario:** Deploy an Ubuntu 22.04 LTS or Windows Server 2022 VM (`vm-app01`) in **Availability Zone 1** with a Standard SSD managed disk, placed inside `snet-web` of `vnet-prod`.

- **Azure Portal Workflow:**Go to **Virtual machines** → **+ Create** → **Azure virtual machine**.Select Resource Group: `rg-compute`, Name: `vm-app01`, Region: `East US`.Under **Availability options**, select **Availability Zones** → **Zone 1**.Select Image (e.g., `Ubuntu 22.04 LTS - Gen2`), Size: `Standard_B2s` (2 vCPU, 4 GiB RAM).Select existing Virtual Network `vnet-prod` and Subnet `snet-web`.

- **Azure CLI Workflow:**

```bash
# 1. Create the resource group
az group create --name rg-compute --location eastus

# 2. Deploy the VM pinned to Availability Zone 1 with SSH key generation
az vm create \
  --resource-group rg-compute \
  --name vm-app01 \
  --image Ubuntu2204 \
  --size Standard_B2s \
  --vnet-name vnet-prod \
  --subnet snet-web \
  --zone 1 \
  --admin-username azureuser \
  --generate-ssh-keys \
  --public-ip-sku Standard \
  --storage-sku StandardSSD_LRS
```

- **CLI Parameter Insight:**`--zone 1`: Pins the VM to physical Availability Zone 1.`--public-ip-sku Standard`: Zone-redundant or zoned VMs **require** a `Standard` SKU Public IP (Basic IP SKU cannot be assigned to zoned resources).

- **Azure PowerShell Workflow:**

```powershell
# 1. Define credential object
$Cred = Get-Credential

# 2. Create the VM configuration object pinned to Zone 1
$VNet = Get-AzVirtualNetwork -ResourceGroupName "rg-networking" -Name "vnet-prod"
$Subnet = Get-AzVirtualNetworkSubnetConfig -Name "snet-web" -VirtualNetwork $VNet

$NIC = New-AzNetworkInterface -Name "vm-app01-nic" `
                              -ResourceGroupName "rg-compute" `
                              -Location "eastus" `
                              -SubnetId $Subnet.Id

$VMConfig = New-AzVMConfig -VMName "vm-app01" -VMSize "Standard_B2s" -Zone "1"
$VMConfig = Set-AzVMOperatingSystem -VM $VMConfig -Linux -ComputerName "vm-app01" `
                                    -Credential $Cred
$VMConfig = Set-AzVMSourceImage -VM $VMConfig -PublisherName "Canonical" `
                                -Offer "0001-com-ubuntu-server-jammy" `
                                -Skus "22_04-lts-gen2" -Version "latest"
$VMConfig = Add-AzVMNetworkInterface -VM $VMConfig -Id $NIC.Id

# 3. Deploy the VM
New-AzVM -ResourceGroupName "rg-compute" -Location "eastus" -VM $VMConfig
```

---

###### Task 2: Configure an Availability Set

- **Scenario:** If a region does not support Availability Zones, configure an **Availability Set** to protect two load-balanced backend VMs from rack power failures (Fault Domains) and hypervisor maintenance reboots (Update Domains).

- **Key Concept for Exam:****Fault Domains (FD):** Physical server rack sharing a power source and network switch. (Default: 2 or 3 depending on region).**Update Domains (UD):** Logical grouping of hardware that can undergo reboot/maintenance simultaneously (Azure defaults to 5, max 20).*Important Constraint:* VMs **cannot** be moved into or out of an Availability Set after creation without deleting and redeploying the VM from its OS disk.

- **Azure CLI Workflow:**

```bash
# 1. Create the Availability Set with 2 Fault Domains and 5 Update Domains
az vm availability-set create \
  --resource-group rg-compute \
  --name as-backend \
  --platform-fault-domain-count 2 \
  --platform-update-domain-count 5

# 2. Deploy VM directly into the Availability Set
az vm create \
  --resource-group rg-compute \
  --name vm-backend01 \
  --image Win2022Datacenter \
  --size Standard_D2s_v5 \
  --availability-set as-backend \
  --admin-username azadmin \
  --admin-password "P@ssw0rd1234!"
```

- **Azure PowerShell Workflow:**

```powershell
# 1. Create the Availability Set
$AvSet = New-AzAvailabilitySet -ResourceGroupName "rg-compute" `
                               -Name "as-backend" `
                               -Location "eastus" `
                               -PlatformFaultDomainCount 2 `
                               -PlatformUpdateDomainCount 5 `
                               -Sku "Aligned"
```

---

###### Task 3: Attach and Resize Managed Data Disks

- **Scenario:** Attach a 128 GiB Premium SSD data disk (`disk-data01`) to `vm-app01` for database storage.

- **Azure CLI Workflow:**

```bash
# 1. Create and attach a managed disk in a single command
az vm disk attach \
  --resource-group rg-compute \
  --vm-name vm-app01 \
  --name disk-data01 \
  --new \
  --size-gb 128 \
  --sku Premium_LRS \
  --caching ReadOnly
```

- **Caching Rules (Exam Tip):**`None` or `ReadOnly`: Recommended for database data and transaction log files.`ReadWrite`: Default for OS disks; avoid for SQL database logs due to write cache corruption risks.

- **Azure PowerShell Workflow:**

```powershell
$VM = Get-AzVM -ResourceGroupName "rg-compute" -Name "vm-app01"

# Create a disk configuration and attach to VM object
$DiskConfig = New-AzDiskConfig -SkuName "Premium_LRS" -Location "eastus" `
                               -CreateOption Empty -DiskSizeGB 128
$Disk = New-AzDisk -ResourceGroupName "rg-compute" -DiskName "disk-data01" -Disk $DiskConfig

$VM = Add-AzVMDataDisk -VM $VM -Name "disk-data01" -CreateOption Attach `
                       -ManagedDiskId $Disk.Id -Lun 0 -Caching ReadOnly

# Commit changes to Azure
Update-AzVM -ResourceGroupName "rg-compute" -VM $VM
```

---

###### Task 4: Deploy Azure App Service and Configure Staging Slots

- **Scenario:** Create a PaaS Web App on Linux (.NET 8) backed by a **Standard (S1)** App Service Plan. Create a `staging` deployment slot for zero-downtime blue/green deployments.

- **Azure CLI Workflow:**

```bash
# 1. Create the App Service Plan (PaaS compute allocation)
az appservice plan create \
  --name asp-production \
  --resource-group rg-compute \
  --is-linux \
  --sku S1

# 2. Create the Web App running .NET 8
az webapp create \
  --name webapp-corpcorp01 \
  --resource-group rg-compute \
  --plan asp-production \
  --runtime "DOTNETCORE:8.0"

# 3. Create a Staging Deployment Slot (Standard S1 tier or higher required)
az webapp deployment slot create \
  --name webapp-corpcorp01 \
  --resource-group rg-compute \
  --slot staging

# 4. Swap Staging into Production (Zero-downtime swap)
az webapp deployment slot swap \
  --resource-group rg-compute \
  --name webapp-corpcorp01 \
  --slot staging \
  --target-slot production
```

- **Azure PowerShell Workflow:**

```powershell
# 1. Create Plan
New-AzAppServicePlan -ResourceGroupName "rg-compute" `
                     -Name "asp-production" `
                     -Location "eastus" `
                     -Tier Standard -NumberofWorkers 1

# 2. Create Web App
New-AzWebApp -ResourceGroupName "rg-compute" `
             -Name "webapp-corpcorp01" `
             -AppServicePlan "asp-production"

# 3. Add Deployment Slot
New-AzWebAppSlot -ResourceGroupName "rg-compute" `
                 -Name "webapp-corpcorp01" `
                 -Slot "staging"
```

---

###### Task 5: Run Serverless Containers with Azure Container Instances (ACI)

- **Scenario:** Spin up an on-demand NGINX container without provisioning or maintaining a host VM, exposing port 80 with a public DNS name label.

- **Azure CLI Workflow:**

```bash
az container create \
  --resource-group rg-compute \
  --name aci-web-task \
  --image mcr.microsoft.com/azuredocs/aci-helloworld \
  --dns-name-label aci-demo-workload-2026 \
  --ports 80 \
  --cpu 1 \
  --memory 1.5 \
  --restart-policy OnFailure
```

- **Restart Policies:**`Always`: For web servers/APIs that must stay online constantly.`OnFailure`: Restarts only if an error code is returned.`Never`: Best for run-once batch scripts and processing jobs.

- **Azure PowerShell Workflow:**

```powershell
New-AzContainerGroup -ResourceGroupName "rg-compute" `
                     -Name "aci-web-task" `
                     -Image "mcr.microsoft.com/azuredocs/aci-helloworld" `
                     -OsType Linux `
                     -DnsNameLabel "aci-demo-workload-2026" `
                     -Port 80 `
                     -Cpu 1 `
                     -MemoryInGB 1.5
```

---

Would you like me to generate an **interactive summary infographic** for Module 4 next to visualize the VM High Availability tiers (Single VM vs. Availability Sets vs. Availability Zones) and App Service deployment slot swaps, or should we advance to our final module, **Module 5: Monitoring, Backup, & Data Protection**?

---

**You:** Yes, generate an interactive summary infographic for Module 4 next to visualize the VM High Availability tiers (Single VM vs. Availability Sets vs. Availability Zones) and App Service deployment slot swaps,

**Notebook:**

I have started generating your interactive visual guide and summary infographic for **Module 4: Azure Compute Resources** in your Studio panel.

📊 When you're ready, we can dive into our final domain, **Module 5: Monitoring, Backup, & Data Protection**—covering Recovery Services Vaults, VM backup/restore workflows, Azure Monitor metrics, Log Analytics KQL queries, and Alert Action Groups.

---

**You:** lets begin

**Notebook:**

I have started generating your interactive **Module 5: Monitoring, Backup, & Data Protection Practice Quiz** in your Studio panel.

Here is the operational guide and architecture breakdown for **Module 5: Monitoring, Backup, & Data Protection**.

---

##### Monitoring & Backup Mental Model: On-Premises vs. Azure

| Concept | On-Premises (Veeam / SCOM / Syslog) | Azure Equivalent |
|---|---|---|
| **Backup Storage Repository** | Dedicated SAN/NAS repository or tape library. | **Recovery Services Vault** (backed by LRS or GRS vault storage). |
| **VM Backup Method** | Hypervisor VSS agent snapshots taking image backups to disk. | **Azure Backup extension (VMSnapshot)** taking application-consistent snapshots to vault storage. |
| **System Event & Audit Logs** | Windows Event Forwarding or Linux rsyslog sending to a SIEM. | **Azure Activity Log** (subscription plane) & **Azure Monitor Resource Diagnostic Logs** (data plane). |
| **Central Log Aggregation** | Splunk indexers or Elasticsearch cluster. | **Log Analytics Workspace** queried using **Kusto Query Language (KQL)**. |
| **Notification Engine** | SMTP relays and pager integrations. | **Azure Monitor Action Groups** (email, SMS, push, webhook, ITSM, Azure Automation Runbooks). |

---

##### Architectural Connection Map: The Observability & Protection Pipeline

```text
+-----------------------------------------------------------------------------------------+
|                                DATA COLLECTION SOURCES                                  |
|                                                                                         |
|  Subscription Events            Resource Metrics & Logs           VM In-Guest Telemetry |
|  [Azure Activity Log]           [Diagnostic Settings]             [Azure Monitor Agent] |
|  (Administrative events,        (NSG flow logs, App logs,         (Perf counters, Syslog|
|   RBAC changes, deployments)     Storage transaction logs)         Windows Event Logs)  |
+-----------------------------------------------------------------------------------------+
                                             |
                                             v
+-----------------------------------------------------------------------------------------+
|                             LOG ANALYTICS WORKSPACE & KQL                               |
|                                                                                         |
|  Centralized Workspace (30 to 730 days retention)                                       |
|  - Table: AzureActivity          - Table: Heartbeat          - Table: Perf              |
|                                                                                         |
|  KQL Query Filter: Heartbeat | where TimeGenerated > ago(1h) | summarize count() by ... |
+-----------------------------------------------------------------------------------------+
                                             |
                                             v
+-----------------------------------------------------------------------------------------+
|                             ALERT RULES & ACTION GROUPS                                 |
|                                                                                         |
|  Alert Condition Met (CPU > 85%, VM Offline, or Admin Delete Operation Detected)       |
|                                                                                         |
|  +-----------------------------------------------------------------------------------+  |
|  | Action Group: Email Admins | SMS On-Call | Trigger Webhook / Logic App / Runbook  |  |
|  +-----------------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------------+
```

---

##### Step-by-Step Operational Walkthroughs

###### Task 1: Create a Recovery Services Vault and Configure Redundancy

- **Scenario:** Provision a vault named `rsv-production` in East US to back up critical infrastructure VMs.

- **Exam & Operational Critical Rule:** Storage redundancy (**Locally Redundant Storage - LRS** vs. **Geo-Redundant Storage - GRS**) must be configured **before** registering or protecting any items. Once items are protected, you cannot change the vault replication type without unprotecting and deleting the backups.

- **Soft Delete:** Enabled by default. Keeps deleted backup data for **14 additional days** without immediate destruction to defend against accidental deletion or ransomware.

- **Azure CLI Workflow:**

```bash
# 1. Create the Recovery Services Vault
az backup vault create \
  --resource-group rg-backup \
  --name rsv-production \
  --location eastus

# 2. Configure Vault storage redundancy to Locally-Redundant (LRS) or Geo-Redundant (GRS)
# Must be executed before any backups are configured!
az backup vault backup-properties set \
  --resource-group rg-backup \
  --name rsv-production \
  --backup-storage-redundancy LocallyRedundant
```

- **Azure PowerShell Workflow:**

```powershell
# 1. Create the vault
$Vault = New-AzRecoveryServicesVault -ResourceGroupName "rg-backup" `
                                    -Name "rsv-production" `
                                    -Location "eastus"

# 2. Set vault context
Set-AzRecoveryServicesVaultContext -Vault $Vault

# 3. Set backup storage redundancy (LRS or GRS)
Set-AzRecoveryServicesBackupProperty -Vault $Vault `
                                    -BackupStorageRedundancy LocallyRedundant
```

---

###### Task 2: Configure a VM Backup Policy and Protect a Workload

- **Scenario:** Create a daily backup policy retaining recovery points for **30 days** with an instant recovery snapshot retention of **2 days**, and enable backup protection for `vm-app01`.

- **Azure CLI Workflow:**

```bash
# 1. Enable backup protection for VM using the DefaultPolicy (or a custom policy)
az backup protection enable-for-vm \
  --resource-group rg-backup \
  --vault-name rsv-production \
  --vm $(az vm show -g rg-compute -n vm-app01 --query id -o tsv) \
  --policy-name "DefaultPolicy"

# 2. Trigger an immediate on-demand initial backup (don't wait for scheduled night window)
az backup protection backup-now \
  --resource-group rg-backup \
  --vault-name rsv-production \
  --container-name "vm-app01" \
  --item-name "vm-app01" \
  --retain-until $(date -u -d "30 days" '+%d-%m-%Y')
```

- **Azure PowerShell Workflow:**

```powershell
# 1. Get the policy and target VM
$Policy = Get-AzRecoveryServicesBackupProtectionPolicy -Name "DefaultPolicy"
$VM = Get-AzVM -ResourceGroupName "rg-compute" -Name "vm-app01"

# 2. Enable protection
Enable-AzRecoveryServicesBackupProtection -ResourceGroupName "rg-backup" `
                                          -VaultId $Vault.ID `
                                          -Name $VM.Name `
                                          -Policy $Policy

# 3. Trigger immediate on-demand backup
$Item = Get-AzRecoveryServicesBackupItem -ContainerType AzureVM -WorkloadType AzureVM
Backup-AzRecoveryServicesBackupItem -Item $Item[0] -ExpiryDateTimeUTC (Get-Date).AddDays(30)
```

---

###### Task 3: Restore Operations (VM Restore vs. File Recovery)

- **Restore Modes:****Create New VM:** Provisions a new VM from the recovery point.**Restore Disks:** Restores the VHD files to a storage account so you can attach them as data disks to examine forensics or build a custom replacement VM.**Replace Existing Disk:** In-place rollback of the VM's active operating system disk to a prior known good snapshot.**Item-Level File Recovery (ILR):** Mounts a temporary executable iSCSI volume from the recovery point directly inside the running guest OS, allowing administrators to copy specific deleted files without restoring the entire VM.

---

###### Task 4: Create a Log Analytics Workspace and Run KQL Queries

- **Scenario:** Provision a Log Analytics workspace (`law-production`) and write basic KQL queries to monitor system health and security events.

- **Azure CLI:**

```bash
# Create Log Analytics Workspace with 30-day retention
az monitor log-analytics workspace create \
  --resource-group rg-monitoring \
  --workspace-name law-production \
  --location eastus \
  --retention-time 30
```

- **Azure PowerShell:**

```powershell
New-AzOperationalInsightsWorkspace -ResourceGroupName "rg-monitoring" `
                                   -Name "law-production" `
                                   -Location "eastus" `
                                   -RetentionInDays 30
```

- **Essential KQL Queries for Admins (Exam & Troubleshooting):**

```kusto
// 1. Identify who deleted or modified resources in the last 24 hours (Activity Log)
AzureActivity
| where TimeGenerated >= ago(24h)
| where OperationNameValue has "delete" or OperationNameValue has "write"
| where ActivityStatusValue == "Success"
| project TimeGenerated, Caller, CallerIpAddress, OperationNameValue, ResourceGroup

// 2. Detect VMs with missing heartbeats (indicates crashed or stopped agent)
Heartbeat
| where TimeGenerated >= ago(30m)
| summarize LastHeartbeat = max(TimeGenerated) by Computer
| where LastHeartbeat < ago(5m)

// 3. Find high CPU spikes across VMs
Perf
| where ObjectName == "Processor" and CounterName == "% Processor Time"
| where TimeGenerated >= ago(1h)
| summarize AvgCPU = avg(CounterValue) by Computer, bin(TimeGenerated, 5m)
| where AvgCPU > 80
```

---

###### Task 5: Configure Alert Rules and Action Groups

- **Scenario:** Configure an **Action Group** that sends an email and SMS to the on-call engineer, and wire it to a **Metric Alert Rule** that triggers whenever `vm-app01` exceeds **85% Average CPU** for 5 consecutive minutes.

- **Azure CLI Workflow:**

```bash
# 1. Create the Action Group with email receiver
az monitor action-group create \
  --resource-group rg-monitoring \
  --name ag-oncall \
  --short-name "OnCallTeam" \
  --action email AdminEmail admin@company.com

# 2. Create the Metric Alert rule on the VM
VM_ID=$(az vm show -g rg-compute -n vm-app01 --query id -o tsv)
AG_ID=$(az monitor action-group show -g rg-monitoring -n ag-oncall --query id -o tsv)

az monitor metrics alert create \
  --resource-group rg-monitoring \
  --name alert-high-cpu \
  --scopes "$VM_ID" \
  --condition "avg Percentage CPU > 85" \
  --window-size 5m \
  --evaluation-frequency 1m \
  --action "$AG_ID" \
  --description "Alert when VM CPU exceeds 85% for 5 minutes"
```

- **Azure PowerShell Workflow:**

```powershell
# 1. Create email notification receiver
$EmailAction = New-AzActionGroupReceiver -Name "AdminEmail" -EmailReceiver -EmailAddress "admin@company.com"

# 2. Create Action Group
$ActionGroup = Set-AzActionGroup -ResourceGroupName "rg-monitoring" `
                                 -Name "ag-oncall" `
                                 -ShortName "OnCallTeam" `
                                 -Receiver $EmailAction

# 3. Create Alert Rule condition
$Condition = New-AzMetricAlertRuleV2Criteria -MetricName "Percentage CPU" `
                                             -TimeAggregation Average `
                                             -Operator GreaterThan `
                                             -Threshold 85

# 4. Deploy Metric Alert
Add-AzMetricAlertRuleV2 -ResourceGroupName "rg-monitoring" `
                        -Name "alert-high-cpu" `
                        -TargetResourceId $VM.Id `
                        -Condition $Condition `
                        -WindowSize (New-TimeSpan -Minutes 5) `
                        -Frequency (New-TimeSpan -Minutes 1) `
                        -ActionGroupId $ActionGroup.Id
```

---

Would you like me to generate the **interactive summary infographic** for Module 5 next to visualize the Recovery Services Vault architecture, restore options, and Azure Monitor alerting pipeline?

---

**You:** Yes

**Notebook:**

I have started generating your interactive visual guide and summary infographic for **Module 5: Monitoring, Backup, & Data Protection** in your Studio panel.

With this, you now have a complete, cohesive AZ-104 study suite:

- **Comprehensive Course Guide:** The end-to-end written syllabus and CLI/PowerShell operational manual.

- **Interactive Quizzes (Modules 1–5):** Scenario-based exam practice apps covering each core domain.

- **Interactive Infographics & Visual Guides (Modules 1–5):** Architecture connection maps, decision trees, and administrative workflows.

🎯 Would you like to review any specific scenario-based trouble spots, or run through a timed, mixed full-length practice exam covering all five domains together?

---

**You:** I want to learn about these sources using Learning Guide

**Notebook:**

Welcome! As your Learning Guide, I'm here to help you master the material from your **AZ-104 YouTube series** and **Microsoft Learn** course at your own pace, keeping things practical and straightforward.

We've already mapped out the 5 core domains and generated your course guide, quizzes, and visual guides:

1. **Identity & Governance** (Entra ID, RBAC, Policy)

2. **Virtual Networking** (VNets, NSGs, Peering, Routing)

3. **Storage Solutions** (Blobs, Lifecycle, Azure Files, SAS)

4. **Compute Resources** (VMs, Availability Sets/Zones, App Services, ACI)

5. **Monitoring & Backup** (Recovery Services, Log Analytics, KQL, Alerts)

Since you have a solid IT background but are newer to Azure CLI and PowerShell, we can tailor every topic so the concepts map to what you already know while demystifying the commands.

To get started: **Which specific topic or module would you like to explore first, and what is your immediate goal today** (e.g., mastering core networking concepts, getting hands-on with CLI/PowerShell syntax, or reviewing a tricky exam scenario)?