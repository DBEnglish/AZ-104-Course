# AZ-104: Microsoft Azure Administrator Accelerated Course Guide

## Course Architecture and Operational Framework

The Microsoft Certified: Azure Administrator Associate (AZ-104) credential validates the core technical proficiencies required to implement, manage, and monitor identity, governance, storage, compute, and virtual networks in cloud environments. As structured across the Microsoft Learn AZ-104T00-A curriculum and the companion thirty-episode technical instructional series, the responsibilities of an Azure Administrator focus on provisioning, sizing, securing, and optimizing operational workloads.

To succeed in this program, administrators build upon key prerequisite proficiencies identified in the foundational training: on-premises virtualization (virtual machines, virtual hard disks, virtual networking), standard networking configurations (TCP/IP, Domain Name System, Virtual Private Networks, firewalls, and encryption), directory services (Active Directory concepts, user and group management, role-based access control), and disaster recovery principles (resilience, backup, and restore mechanics).

The five functional domains interlock to form an end-to-end administration lifecycle:

- **Identity & Governance:** Establishes the boundary of trust, tenant directory structure, and rule enforcement via Microsoft Entra ID, Azure RBAC, and Azure Policy.

- **Virtual Networking:** Delivers secure connectivity, traffic isolation, routing, and distribution across cloud and hybrid environments.

- **Storage Solutions:** Governs unstructured data, enterprise file shares, access tiers, and encryption controls.

- **Compute Resources:** Oversees virtual machine provisioning, high-availability configurations, scalable web applications, and container instances.

- **Monitoring & Protection:** Provides continuous operational observability, incident alerting, and automated data recovery.

## Module 1: Managing Azure Governance, Identities, and Core Architecture

### Curriculum Scope and Source Alignment

Module 1 integrates the foundational governance and identity modules from the Microsoft Learn syllabus with Episodes 1 through 7 of the video training series:

- Episode 1: Course Introduction and Administrative Scope

- Episode 2: Understand Microsoft Entra ID

- Episode 3: Create, Configure, and Manage Identities

- Episode 4: Describe the Core Architectural Components of Azure

- Episode 5: Azure Policy Initiatives

- Episode 6: Secure Your Azure Resources with Azure Role-Based Access Control (Azure RBAC)

- Episode 7: Configure Azure Resources with the Azure Portal, PowerShell, and the Azure CLI

### Technical Analysis and Structural Mechanics

#### 1. Identity Foundation: Microsoft Entra ID

Microsoft Entra ID serves as Azure’s cloud-based identity and access management service. Administrators must clearly distinguish Entra ID from legacy Windows Server Active Directory Domain Services (AD DS). While AD DS utilizes Kerberos, NTLM, and LDAP, Entra ID communicates via modern Internet authentication protocols including OAuth 2.0, OpenID Connect, and SAML. User identities, group objects (Security groups versus Microsoft 365 groups), and administrative assignments form the bedrock of authentication across cloud resources.

#### 2. Resource Hierarchy and Architectural Inheritance

Azure organizes resources through a strict four-level administrative hierarchy:

1. **Management Groups:** Containers above subscriptions that allow governance, compliance, and RBAC policies to be applied across multiple subscriptions simultaneously. The Root Management Group encompasses all subscriptions within the directory.

2. **Subscriptions:** Administrative and financial boundaries. Each subscription links to a single Entra ID tenant and serves as the billing quota container.

3. **Resource Groups:** Logical containers for deploying and managing Azure resources that share a lifecycle, administrative boundary, and operational lifespan.

4. **Resources:** Individual cloud service instances (virtual machines, storage accounts, virtual networks).

#### 3. Access Control: Azure RBAC vs. Azure Policy

Administrators must maintain a sharp operational distinction between Azure RBAC and Azure Policy:

- **Azure RBAC:** Dictates who can perform which actions on what resources (authentication and authorization). An RBAC assignment consists of three components: Security Principal (User, Group, Service Principal, or Managed Identity), Role Definition (built-in roles like Owner, Contributor, Reader, or custom roles defining actions and not-actions), and Scope (Management Group, Subscription, Resource Group, or Resource). Role assignments are inherited downward through the hierarchy.

- **Azure Policy:** Enforces resource properties and operational rules regardless of who initiates the request. Policies evaluate resource state during deployment and update cycles, executing enforcement effects such as Deny, Audit, Append, or Modify. Multiple related policy definitions are grouped into Initiatives (policy sets) to streamline enterprise compliance tracking.

### Relationship & Inheritance Map

The table below illustrates how administrative tools operate across the Azure hierarchy and how rules cascade to subordinate layers:

| Administrative Level | Scope Level | Primary Governance Tool | Inheritance Behavior | Typical Administrative Action |

|---|---|---|---|---|

| Root Management Group | Tenant-wide | Azure Policy Initiatives | Cascades to all Subscriptions and Child Groups | Restricting resource deployment regions globally |

| Management Group | Regional / Business Unit | Management Group Policies & RBAC | Cascades to member Subscriptions | Assigning Auditor or Compliance Reader roles |

| Subscription | Billing Boundary | Budget Alerts & Subscription RBAC | Cascades to all Resource Groups | Assigning Contributor rights to DevOps leads |

| Resource Group | Lifecycle Container | Resource Group RBAC & Resource Locks | Cascades to all hosted Resources | Applying ReadOnly or CanNotDelete locks |

| Resource | Individual Instance | Explicit Resource-level Role Assignment | End of inheritance chain | Granting specific Virtual Machine Contributor access |

### Administrative Examples & Tooling Workflows

Episode 7 establishes the command-line paradigms for administrative automation. To provision a standard governance framework, administrators utilize the Azure Command-Line Interface (CLI) or Azure PowerShell.

#### Azure CLI Workflow: Governance Deployment

```
# Log in and set active subscription
az login
az account set --subscription "Production-Workloads-Sub"

# Create a designated governance Resource Group
az group create --name "rg-identity-prod" --location "eastus"

# Assign built-in Reader role to a Security Group at Resource Group scope
az role assignment create \
  --assignee-object-id "00000000-0000-0000-0000-000000000000" \
  --role "Reader" \
  --resource-group "rg-identity-prod"
```

#### Azure PowerShell Workflow: Initiative Assignment

```
# Authenticate and select context
Connect-AzAccount
Set-AzContext -Subscription "Production-Workloads-Sub"

# Group multiple policy definitions into an initiative and assign at subscription scope
$policy1 = Get-AzPolicyDefinition -Name "e56962a4-4747-44cd-bf6b-327d664b9c66" # Allowed locations
$initiative = New-AzPolicySetDefinition -Name "enterprise-baseline" -PolicyDefinition "[$policy1]"
New-AzPolicyAssignment -Name "enforce-baseline" -PolicySetDefinition $initiative -Scope "/subscriptions/00000000-0000-0000-0000-000000000000"
```

### Module 1 Practice Quiz

#### Question 1

An organization requires that virtual machines can only be deployed in the East US and West US regions. A systems administrator with the Owner role attempts to provision a virtual machine in North Europe. Which mechanism will evaluate this request, and what is the outcome?

- A) Azure RBAC will evaluate the request and permit it because the user is an Owner.

- B) Azure Policy will evaluate the request, override RBAC permissions, and block deployment with a Deny action.

- C) Azure Policy will log an audit event but allow deployment because the user holds Owner permissions.

- D) Management Group locks will prevent provisioning in unapproved regions.

*Answer:* **B**
*Explanation:* Azure Policy governs resource state and compliance, evaluating incoming Resource Manager requests regardless of the caller's RBAC role. Even an Owner cannot bypass a policy rule configured with a Deny effect.

#### Question 2

A team lead requires permission to manage virtual machines in the `rg-finance-apps` resource group without having access to modify virtual networks or storage accounts in that same resource group. What is the most operationally secure configuration?

- A) Assign the lead the Contributor role at the Subscription scope.

- B) Assign the lead the Owner role at the Resource Group scope.

- C) Assign the lead the Virtual Machine Contributor role at the `rg-finance-apps` Resource Group scope.

- D) Create an Azure Policy denying modifications to network and storage resources.

*Answer:* **C**
*Explanation:* The Virtual Machine Contributor role provides complete operational control over virtual machines while denying rights to manage the underlying VNets or Storage Accounts unless permissions are granted explicitly. Applying this role at the Resource Group scope respects the principle of least privilege.

### Module 1 Summary & Governance Reference

The following matrix summarizes the essential operational constraints, inheritance dynamics, and enforcement models governing Azure identity and architectural structures:

| Governance Component | Purpose | Key Attributes | Exam Rule / Operational Constraint |

|---|---|---|---|

| Microsoft Entra ID | Identity & Access Provider | Flat directory; OAuth/OIDC/SAML | Does not support organizational units (OUs) or Group Policy Objects natively. |

| Azure RBAC | Authorization engine | Role Definition + Principal + Scope | Explicit NotActions deny permissions; assignments inherit downward. |

| Azure Policy | Compliance & state enforcement | JSON definitions; Initiatives | Evaluates before resource creation; overrides administrative permissions. |

| Resource Locks | Accidental change prevention | ReadOnly, CanNotDelete | Inherited by child resources; CanNotDelete allows resource modification. |

## Module 2: Virtual Networking, Traffic Management, and Network Operations

### Curriculum Scope and Source Alignment

Module 2 aligns with the Microsoft Learn Virtual Networking learning path and Episodes 8 through 15:

- Episode 8: Configure Virtual Networks

- Episode 9: Configure Network Security Groups

- Episode 10: Host Your Domain on Azure DNS

- Episode 11: Configure Azure Virtual Network Peering

- Episode 12: Manage and Control Traffic Flow with Routes

- Episode 13: Introduction to Azure Load Balancer

- Episode 14: Introduction to Azure Application Gateway

- Episode 15: Introduction to Azure Network Watcher

### Technical Analysis and Structural Mechanics

#### 1. Core Virtual Network Architecture

Azure Virtual Networks (VNets) provide isolated private networking within cloud infrastructure:

- **IP Address Spaces:** Configured using CIDR notation (such as `10.0.0.0/16`). Azure reserves 5 IP addresses per subnet: the network address (x.x.x.0), default gateway (x.x.x.1), Azure DNS mappings (x.x.x.2, x.x.x.3), and network broadcast (x.x.x.255).

- **Network Security Groups (NSGs):** Contain lists of Access Control List (ACL) rules that permit or deny inbound and outbound traffic. Rules are processed sequentially based on an integer priority (100 to 4096), where lower numbers take precedence. Default rules exist at priority 65000 and higher (AllowVNetInBound, AllowAzureLoadBalancerInBound, DenyAllInBound). NSGs can be associated at the subnet level or directly to a network interface (NIC).

#### 2. VNet Peering and Routing Topologies

- **Virtual Network Peering:** Connects two VNets directly over the Microsoft backbone network with low latency and high bandwidth. Traffic is private and does not traverse the public internet. Peering cannot have overlapping address spaces. By default, peering is non-transitive: if VNet A is peered to VNet B, and VNet B is peered to VNet C, VNet A cannot communicate with VNet C without an intermediary router or gateway.

- **User-Defined Routes (UDRs):** System routes automatically direct traffic between subnets, peered VNets, and the internet. Administrators override system routes by associating a Route Table with a subnet, defining custom routes with specific Next Hop types (Virtual Appliance, Virtual Network Gateway, None, Internet, or VirtualNetworkLocal).

#### 3. Traffic Distribution: Azure Load Balancer vs. Application Gateway

The curriculum distinguishes between Layer 4 and Layer 7 distribution services:

- **Azure Load Balancer (Layer 4):** Operates at the transport layer (TCP/UDP). Distributes traffic using a 5-tuple hash (source IP, source port, destination IP, destination port, protocol). Available in Basic and Standard SKUs. Standard Load Balancers support Availability Zones, feature secure-by-default inbound rules (requiring an NSG), and scale up to 1,000 backend instances.

- **Azure Application Gateway (Layer 7):** Operates at the application layer (HTTP/HTTPS). Capable of SSL/TLS termination, URL path-based routing (such as routing `/images/*` to a dedicated backend pool), cookie-based session affinity, and web application firewall (WAF) integration.

#### 4. Diagnostic Network Monitoring: Network Watcher

Network Watcher provides network performance monitoring and diagnostic tools:

- **IP Flow Verify:** Tests whether a packet is allowed or denied based on the effective NSG rules applied to a specific NIC.

- **Next Hop:** Determines if traffic is being routed incorrectly by inspecting the effective route table for a given VM.

- **NSG Flow Logs & Packet Capture:** Captures raw IP traffic flow and packet-level data for security audits and deep troubleshooting.

### Network Traffic and Routing Flow

Traffic flow through an enterprise Azure virtual network follows a defined evaluation hierarchy:

1. **Inbound Packet Arrival:** Traffic arrives at the Azure boundary and targets a public IP or private frontend.

2. **Protocol Routing Decision:***HTTP/HTTPS Traffic (Layer 7):* Evaluated by Azure Application Gateway for SSL/TLS termination, URL path-based rules, and WAF inspection before routing to the backend pool.*TCP/UDP Traffic (Layer 4):* Evaluated by Azure Load Balancer using a 5-tuple hash algorithm to balance load across VM network interfaces.

3. **Subnet & NIC NSG Evaluation:** Traffic is filtered by subnet-level NSG rules (priorities 100 to 4096), followed by NIC-level NSG rules. Lowest priority number takes precedence.

4. **Route Table Lookup:** Outbound traffic from subnets checks User-Defined Routes (UDRs). If custom next-hop rules (such as a Virtual Appliance firewall) exist, system routes are overridden.

5. **Peered VNet Forwarding:** If targeting a peered network, traffic traverses the Microsoft backbone directly, provided peering is established and non-overlapping.

### Operational Routing and Peering Comparison

The matrix below contrasts the operational characteristics of Azure's primary load distribution and network connectivity mechanisms:

| Architecture Feature | Azure Load Balancer | Azure Application Gateway | VNet Peering |

|---|---|---|---|

| OSI Layer | Layer 4 (Transport: TCP/UDP) | Layer 7 (Application: HTTP/HTTPS) | Layer 3 (Network IP routing) |

| Routing Intelligence | Hash-based (Source IP/Port, Dest IP/Port) | Path-based, host-based, cookie affinity | Direct private IP packet forwarding |

| Security Features | Standard SKU requires NSGs | Built-in Web Application Firewall (WAF) | Isolation by default; non-transitive |

| Typical Target | Database backends, internal TCP services | Multi-page web apps, REST APIs | Connecting spoke VNets to hub VNets |

### Module 2 Practice Quiz

#### Question 1

VNet-Hub is peered to VNet-Spoke1 and VNet-Spoke2. There is no direct peering between VNet-Spoke1 and VNet-Spoke2. A virtual machine in Spoke1 attempts to communicate with a virtual machine in Spoke2 using its private IP address. By default, what will occur?

- A) The traffic will route through VNet-Hub automatically because peering is transitive.

- B) The traffic will fail because VNet peering is non-transitive.

- C) Azure DNS will resolve the address, but an NSG will drop the packets.

- D) The Standard Load Balancer will forward the traffic across the hub.

*Answer:* **B**
*Explanation:* VNet peering is non-transitive. For Spoke1 to communicate with Spoke2 through Hub, an administrator must deploy a Network Virtual Appliance (NVA) or Gateway in the Hub, enable Gateway Transit, and configure User-Defined Routes (UDRs) on the spoke subnets.

#### Question 2

An administrator deploys an Application Gateway to distribute traffic to a backend pool of web servers. When testing connectivity, users navigating to `https://example.com/videos/` must be routed to a specialized media cluster, while all other requests route to a default web cluster. What configuration enables this?

- A) A 5-tuple hash rule on an Azure Load Balancer.

- B) A User-Defined Route specifying a Virtual Appliance next hop.

- C) Path-based routing rules configured on the Azure Application Gateway.

- D) An IP Flow Verify diagnostic rule in Azure Network Watcher.

*Answer:* **C**
*Explanation:* Azure Application Gateway operates at Layer 7 and supports URL path-based routing, which directs HTTP requests based on URL path strings to distinct backend target pools.

### Module 2 Summary & Networking Reference

The table below outlines key limits, configuration rules, and troubleshooting utilities across virtual networking components:

| Component | Key Rules & Limits | Troubleshooting Tool |

|---|---|---|

| Subnet Allocation | 5 reserved IP addresses per subnet (.0, .1, .2, .3, .255) | Azure Portal Subnet Overview |

| NSG Rules | Priority integers 100–4096; evaluated sequentially; lowest wins | Network Watcher: IP Flow Verify |

| Custom Routes | Overrides system routes; Next Hop: Virtual Appliance / Gateway | Network Watcher: Next Hop |

| VNet Peering | Private Microsoft backbone; zero public exposure; non-transitive | Effective Routes view on VM NIC |

## Module 3: Storage Implementations, Data Protection, and Security

### Curriculum Scope and Source Alignment

Module 3 covers the Microsoft Learn storage learning path along with Episodes 16 through 19:

- Episode 16: Configure Storage Accounts

- Episode 17: Configure Azure Blob Storage

- Episode 18: Configure Azure Storage Security

- Episode 19: Configure Azure Files

### Technical Analysis and Structural Mechanics

#### 1. Storage Account Foundations & Redundancy Models

Azure Storage Accounts provide a scalable namespace for Blob (object), File (SMB/NFS), Table (NoSQL), and Queue storage. The primary architectural decision involves selecting the redundancy configuration based on recovery time and regional survival requirements:

- **Locally Redundant Storage (LRS):** Replicates data three times synchronously within a single physical data center. Protects against hardware failures (disk, rack failure) but vulnerable to data center loss.

- **Zone-Redundant Storage (ZRS):** Replicates data synchronously across three distinct Azure Availability Zones in the primary region. Protects against data center-level outages.

- **Geo-Redundant Storage (GRS):** Replicates data three times within the primary region (via LRS) and then replicates asynchronously to a secondary paired region hundreds of miles away (LRS in secondary).

- **Geo-Zone-Redundant Storage (GZRS):** Combines zonal redundancy in the primary region (ZRS) with asynchronous replication to a secondary paired region (LRS).

- **Read-Access Options (RA-GRS / RA-GZRS):** Grants direct read-only access to secondary endpoints even when the primary region is fully operational.

#### 2. Blob Storage Architecture and Lifecycle Tiers

Blob storage organizes unstructured data into Containers holding Block Blobs, Append Blobs, or Page Blobs. Administrators optimize cost through access tier management:

- **Hot Tier:** Optimized for frequently accessed data; highest storage capacity cost, lowest access and transaction costs.

- **Cool Tier:** Optimized for infrequently accessed data stored for at least 30 days; lower capacity cost, higher access fee.

- **Cold Tier:** Designed for rarely accessed data stored for at least 90 days; intermediate pricing between Cool and Archive.

- **Archive Tier:** Offline storage for historical archives held for at least 180 days; lowest capacity cost, highest access cost and latency (requires rehydration taking hours).

- **Lifecycle Management Policies:** Automated JSON-driven rules that transition blobs from Hot to Cool, Cold, or Archive, or delete expired blobs based on last modified or creation timestamps.

#### 3. Storage Security and Shared Access Signatures (SAS)

Securing storage requires layered defenses:

- **Firewalls & Virtual Networks:** Default setting permits all networks. Restricting access limits traffic to specific public IP ranges or designated Azure VNet subnets via Service Endpoints or Private Endpoints.

- **Authentication Mechanisms:** Entra ID role-based authentication (Storage Blob Data Contributor, Storage Blob Data Reader) is preferred over Account Keys.

- **Shared Access Signatures (SAS):** Granular URI tokens granting temporary, restricted access to storage resources.*Account SAS:* Delegated access across account-level operations.*Service SAS:* Delegated access to a specific resource (blob, container, queue, file).*User Delegation SAS:* Secured using Entra ID credentials rather than storage account shared keys, providing superior security and auditability.

#### 4. Azure Files and Hybrid File Synchronization

Azure Files provides fully managed cloud file shares accessible via Server Message Block (SMB) and Network File System (NFS). Azure File Sync transforms on-premises Windows Servers into local caches for Azure file shares, utilizing Cloud Tiering to retain frequently accessed files locally while tiering infrequently accessed files to the cloud.

### Storage Redundancy and Replication Matrix

The table below contrasts data resilience, failure domain scope, and secondary region accessibility across redundancy configurations:

| Redundancy Level | Data Copies | Failure Domain Protection | Secondary Region Access |

|---|---|---|---|

| LRS | 3 (Single DC) | Disk, node, and rack failures within one DC | None |

| ZRS | 3 (Across 3 Zones) | Entire physical data center failure in primary region | None |

| GRS | 6 (3 Primary, 3 Secondary) | Regional disaster (primary region destruction) | Read access only upon failover (unless RA-GRS) |

| GZRS | 6 (3 Zonal Primary, 3 Secondary) | Zonal failure in primary + regional disaster protection | Read access only upon failover (unless RA-GZRS) |

### Lifecycle Tier Progression Workflow

Automated lifecycle management transitions unstructured blob data across operational tiers based on retention schedules:

1. **Ingestion in Hot Tier:** Data is created and read frequently during active processing.

2. **Transition to Cool Tier:** After 30 days without read activity, lifecycle policy transitions data to reduce capacity cost.

3. **Transition to Cold Tier:** After 90 days of inactivity, data shifts to lower-cost cold storage.

4. **Transition to Archive Tier:** After 180 days, compliance data moves to offline archive storage.

5. **Rehydration Process:** If archive data must be accessed, administrators initiate rehydration to Hot or Cool, which requires several hours to complete.

### Module 3 Practice Quiz

#### Question 1

An organization archives legal documents that must be retained for seven years. These documents are accessed less than once a year, but when retrieved, the business can wait several hours for availability. Which storage configuration minimizes long-term holding costs?

- A) Blob Storage configured with the Cool access tier and GRS redundancy.

- B) Blob Storage configured with the Archive access tier and LRS redundancy.

- C) Azure Files Premium share with Cloud Tiering enabled.

- D) Blob Storage configured with the Hot access tier and ZRS redundancy.

*Answer:* **B**
*Explanation:* The Archive access tier offers the lowest storage capacity costs. Because legal archives tolerate retrieval latency (rehydration times of several hours), and LRS provides the lowest baseline cost within a single region, this combination minimizes storage expenditure.

#### Question 2

A developer needs to provide external contractors temporary upload access to a single container in an Azure Storage Account for 24 hours. The storage account key must never be shared, and access must expire automatically. What should the administrator generate?

- A) Storage Account access key rotation policy.

- B) A User Delegation SAS token constrained to the container with Write and Create permissions and a 24-hour expiration.

- C) A custom Azure RBAC role assigned at the Subscription scope.

- D) An Azure Active Directory Application Registration with global Owner rights.

*Answer:* **B**
*Explanation:* A User Delegation SAS is signed using Entra ID credentials rather than the master storage keys, limiting exposure to the targeted container and enforcing automatic expiration after the designated time window.

### Module 3 Summary & Storage Reference

The table below outlines key administrative parameters, lifecycle rules, and operational constraints for Azure Storage:

| Storage Concept | Core Rule | Critical Operational Limit |

|---|---|---|

| Redundancy | LRS (1 DC), ZRS (3 Zones), GRS/GZRS (Cross-region) | Secondary endpoints in GRS require RA-GRS for read access without manual failover. |

| Access Tiers | Hot (frequent), Cool (30d min), Cold (90d min), Archive (180d min) | Early deletion from Cool/Cold/Archive incurs prorated penalty fees. |

| SAS Tokens | User Delegation SAS preferred over Account SAS | Account SAS relies on primary/secondary keys; compromised keys invalidate tokens. |

| Azure Files | Cloud Tiering retains hot files on-prem | Azure File Sync requires Windows Server with the File Sync agent installed. |

## Module 4: Azure Compute Deployment, Availability, and Scaling

### Curriculum Scope and Source Alignment

Module 4 synthesizes the Azure compute syllabus with Episodes 20 through 24:

- Episode 20: Introduction to Azure Virtual Machines

- Episode 21: Configure Virtual Machine Availability

- Episode 22: Configure Azure App Service Plans

- Episode 23: Configure Azure App Service

- Episode 24: Configure Azure Container Instances

### Technical Analysis and Structural Mechanics

#### 1. Virtual Machine Provisioning & Sizing

Azure Virtual Machines provide Infrastructure-as-a-Service (IaaS) computing. Administrators select sizes from standard series (General Purpose D-series, Compute Optimized F-series, Memory Optimized E-series, Storage Optimized L-series) based on workload requirements. Operating system and data disks utilize Managed Disks (Standard HDD, Standard SSD, Premium SSD, Ultra Disk).

#### 2. High Availability: Fault Domains, Update Domains, and Availability Zones

To design resilient compute workloads, administrators configure availability models:

- **Availability Sets:** Logical groupings that protect VMs from hardware failures and planned maintenance within a single data center.*Fault Domains (FD):* Represent shared physical hardware, power, and network switches. Azure typically provides up to 3 Fault Domains.*Update Domains (UD):* Represent groups of VMs and underlying hardware that can be rebooted concurrently during planned maintenance. Azure provides up to 20 Update Domains.

- **Availability Zones:** Physically separate data centers within an Azure region, each with independent power, cooling, and networking. Distributing VMs across multiple Availability Zones provides a 99.99% SLA for compute instances.

- **Virtual Machine Scale Sets (VMSS):** Manage collections of identical, auto-scaling VMs that adjust capacity dynamically based on CPU, memory, or metric triggers.

#### 3. Platform-as-a-Service: Azure App Service

Azure App Service is an HTTP-based PaaS solution for hosting web applications, REST APIs, and mobile backends.

- **App Service Plans:** Define the compute resources, region, instance count, and pricing tier (Free/Shared, Basic, Standard, Premium, Isolated) allocated to the web app. Scaling occurs vertically (scaling up to higher CPU/RAM tiers) or horizontally (scaling out to multiple VM instances).

- **Deployment Slots:** Staging environments with their own hostnames. Allows testing code before executing zero-downtime Slot Swaps, swapping production and staging virtual IPs instantly. Configuration settings can be marked as "slot settings" to prevent swapping environmental parameters (such as database connection strings).

#### 4. Serverless Containers: Azure Container Instances (ACI)

Azure Container Instances provides serverless container deployment without orchestrating virtual machines or adopting full Kubernetes clusters. ACI supports fast startup times, per-second billing, public IP addressing, and mounting Azure Files shares as persistent container volumes.

### Compute Availability and SLA Architecture

The table below details the physical isolation levels and service level agreements (SLAs) across Azure compute availability designs:

| High Availability Strategy | Physical Isolation Level | Architectural Construct | SLA Guarantee |

|---|---|---|---|

| Single VM (Premium SSD) | Single physical server | Dedicated managed OS disk | 99.9% |

| Availability Set | Single Data Center | Split across Fault Domains (FD) & Update Domains (UD) | 99.95% |

| Availability Zones | Zonal Isolation | Split across 2+ distinct data center facilities | 99.99% |

| Cross-Region VMSS | Regional Isolation | Paired-region secondary disaster recovery site | Site Recovery Dependent |

### Compute Selection and Lifecycle Flow

Administrators choose the appropriate compute hosting model based on architectural control requirements:

1. **Workload Control Evaluation:***Direct OS/Kernel Control Needed (IaaS):* Deploy Azure Virtual Machines. Configure Availability Sets for rack resilience or Availability Zones for facility-level survival.*Managed Web App / API (PaaS):* Deploy Azure App Service. Choose Standard or Premium App Service Plan to unlock custom domains, auto-scaling, and deployment slots.*Isolated Containerized Task (Serverless CaaS):* Deploy Azure Container Instances for rapid, event-driven container execution without managing underlying VMs.

2. **Scalability Configuration:***VM Workloads:* Configure Virtual Machine Scale Sets with metric rules (such as scaling out when average CPU exceeds 75%).*App Service Workloads:* Configure auto-scale rules on the App Service Plan to add instances horizontally.

### Module 4 Practice Quiz

#### Question 1

An administrator deploys three virtual machines hosting a mission-critical line-of-business application. The organization requires protection against unexpected rack-level hardware failure and planned host operating system updates within the primary data center. How should the VMs be configured?

- A) Deploy all three VMs into distinct Resource Groups.

- B) Place the three VMs into an Availability Set with 3 Fault Domains and multiple Update Domains.

- C) Deploy the VMs into separate Azure subscriptions.

- D) Configure an App Service Plan using the Free tier.

*Answer:* **B**
*Explanation:* Availability Sets distribute virtual machines across physical racks (Fault Domains) to safeguard against hardware failure, and across Update Domains to ensure instances are not rebooted simultaneously during maintenance.

#### Question 2

A web application hosted on Azure App Service requires testing of a major version update with live production traffic. The administrator must ensure that if issues arise, the deployment can be rolled back instantly without service disruption. Which feature should be used?

- A) Azure Container Instances restart policies.

- B) Virtual Machine Scale Set auto-scale rules.

- C) App Service Deployment Slots with slot swapping.

- D) Availability Zone failover policies.

*Answer:* **C**
*Explanation:* App Service Deployment Slots allow administrators to deploy updates into a staging slot, validate functionality, and execute a zero-downtime slot swap with production. If errors occur, another swap immediately restores the prior version.

### Module 4 Summary & Compute Reference

The table below summarizes the operational limits, scaling triggers, and constraints of Azure compute services:

| Compute Platform | Abstraction Level | Scaling Mechanism | Key Administrative Rule |

|---|---|---|---|

| Virtual Machines | IaaS | Vertical (resize) / VMSS Horizontal | Availability Sets must be configured at VM creation; cannot move existing VMs into a set. |

| App Service | PaaS | Scale Up (Tier) / Scale Out (Instances) | Free/Shared tiers do not support custom domains or deployment slots. |

| Container Instances | Serverless CaaS | Per-container CPU/Memory allocation | Persistent data requires mounting an Azure Files volume. |

## Module 5: Infrastructure Monitoring, Incident Alerting, and Backup

### Curriculum Scope and Source Alignment

Module 5 synthesizes the final domain of the Microsoft Learn syllabus and Episodes 25 through 29:

- Episode 25: Introduction to Azure Backup

- Episode 26: Protect Your Virtual Machines by Using Azure Backup

- Episode 27: Introduction to Azure Monitor

- Episode 28: Improve Incident Response with Alerting on Azure

- Episode 29: Analyze Your Infrastructure Using Azure Monitor Logs & Course Conclusion

### Technical Analysis and Structural Mechanics

#### 1. Holistic Cloud Observability: Azure Monitor

Azure Monitor provides centralized data collection and analysis across Azure resources. It ingests data into two fundamental stores:

- **Metrics:** Numerical values that describe some aspect of a system at a particular point in time (e.g., CPU percentage, disk IOPS, network ingress). Stored in a lightweight time-series database optimized for real-time alerting and fast dashboard visualization.

- **Logs:** Complex structured event and performance records organized into tables. Log data is stored in Log Analytics Workspaces and queried using Kusto Query Language (KQL).

#### 2. Incident Response and Automated Alerting

Azure Monitor Alerts notify administrators of infrastructure incidents and can trigger automated remediation:

- **Alert Rules:** Define the criteria for firing an alert based on Metric conditions (static or dynamic thresholds) or Log queries (KQL queries evaluating row count or aggregated values).

- **Action Groups:** Collections of notification preferences and automated actions linked to alert rules. Can send SMS, push notifications, voice calls, or emails, and execute automated workflows via Azure Functions, Logic Apps, Webhooks, or Azure Automation Runbooks.

#### 3. Disaster Recovery and Data Protection: Azure Backup

Azure Backup provides native, secure data protection for cloud and on-premises assets:

- **Recovery Services Vault:** A storage entity in Azure that houses data and backup points. Manages backup policies and coordinates recovery across Virtual Machines, SQL workloads, and Azure Files.

- **Azure VM Backup Architecture:** Leverages VM backup extensions (VMSnapshot on Windows, VMSnapshotLinux on Linux) to take application-consistent snapshots for Windows (via VSS) and file-system consistent snapshots for Linux without shutting down the virtual machine.

- **Backup Policies:** Govern frequency (daily, weekly), snapshot retention windows, and vault-standard retention rules. Instant Restore retains local snapshots for 1 to 5 days for rapid recovery before data transfers to vault storage.

### Observability & Incident Response Workflow

Observability pipelines route infrastructure signals from collection to incident resolution:

1. **Telemetry Generation:** Resources (VMs, subnets, storage accounts) generate numerical metrics and operational logs.

2. **Ingestion Processing:**Numerical metrics route to the real-time time-series database.Diagnostics and activity events route to a central Log Analytics Workspace.

3. **Rule Evaluation:**Metric alerts evaluate thresholds at 1-minute frequencies for rapid incident detection.Log search alerts evaluate KQL query conditions on a scheduled polling interval.

4. **Action Group Trigger:** When alert criteria are met, an Action Group initiates responses:Personnel notifications via email, SMS, and push alerts.Automated remediation via Webhooks, Logic Apps, or Azure Automation Runbooks.

### Module 5 Practice Quiz

#### Question 1

An administrator needs an alert triggered whenever the CPU utilization of any virtual machine in a production resource group exceeds 85% for five consecutive minutes. The alert must automatically send an email to the on-call engineer and execute an Azure Automation runbook. What components are required?

- A) An Azure Network Watcher flow log rule and an NSG rule.

- B) A Metric Alert Rule scoped to the resource group targeting Percentage CPU, coupled with an Action Group containing an email receiver and runbook action.

- C) A KQL query executed manually in a Log Analytics Workspace once daily.

- D) An Azure Policy definition with an Audit effect.

*Answer:* **B**
*Explanation:* Metric alert rules evaluate numerical performance counters (like CPU utilization) at high frequency. When criteria are met, the alert rule triggers an Action Group to notify personnel and initiate automated runbooks.

#### Question 2

When backing up an Azure Virtual Machine using Azure Backup, what ensures that application transactions and pending memory buffers are written cleanly to disk before the backup snapshot completes?

- A) Instant Restore local snapshot caching.

- B) The Volume Shadow Copy Service (VSS) coordination provided by the Azure VM Backup extension.

- C) Azure Storage Geo-Redundant replication.

- D) Network Watcher packet capture agents.

*Answer:* **B**
*Explanation:* On Windows virtual machines, the Azure VM Backup extension interacts directly with the Volume Shadow Copy Service (VSS) to generate application-consistent snapshots, ensuring database transactions and memory caches flush to disk.

### Module 5 Summary & Operations Reference

The table below outlines the primary functions, data lifecycles, and operational constraints across Azure monitoring and data protection services:

| Component | Primary Function | Retention / Ingestion Mechanics | Key Administrative Rule |

|---|---|---|---|

| Azure Monitor Metrics | Real-time performance tracking | Lightweight time-series store (93-day retention) | Best for immediate threshold alerts (low latency). |

| Log Analytics (KQL) | Deep diagnostic log analysis | Workspace-based (configurable 30 to 730 days) | Required for querying activity logs, diagnostic logs, and multi-resource events. |

| Action Groups | Notification and runbook dispatcher | Global Azure Monitor construct | Can be shared across multiple metric and log alert rules. |

| Recovery Services Vault | Backup & disaster recovery repository | Vault-tier retention + Instant Restore (1–5 days) | VM backup requires the Azure VM Agent to execute extensions. |

## Administrator Certification Readiness Matrix

To verify preparation for the AZ-104 certification exam and production operational duties, administrators should confirm competency across the five core syllabus areas:

1. **Identity & Governance:** Creating users and groups, configuring role assignments with least privilege, and implementing policy initiatives across management groups.

2. **Virtual Networking:** Managing subnet IP allocations, evaluating NSG rule priorities, configuring peering, setting up custom routes with virtual appliances, and provisioning load balancer backend pools.

3. **Storage:** Selecting appropriate redundancy (LRS, ZRS, GRS, GZRS), implementing lifecycle management policies, and securing access via User Delegation SAS tokens.

4. **Compute:** Deploying high-availability VMs across Fault/Update Domains and Availability Zones, configuring auto-scaling VMSS, and managing App Service deployment slots.

5. **Monitoring & Protection:** Constructing KQL queries, configuring metric alerts and action groups, and scheduling automated backup policies through Recovery Services vaults.