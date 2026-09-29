# Forensics Layer Implementation Details

## Cryptographic Specification
1. **Hash Function**: NIST FIPS 180-4 SHA-256 producing 256-bit (64 hex characters) digests.
2. **Canonical Leaf Encoding**:
   $$\text{leaf\_hash}_i = \text{SHA256}(\text{JSON}_{\text{canonical}}(\text{event}_i))$$
   Keys sorted alphabetically, whitespace removed (`separators=(',', ':')`), UTF-8 encoded.
3. **Tree Construction (RFC 6962 Standard)**:
   - For adjacent nodes at level $k$:
     $$\text{parent} = \text{SHA256}(\text{left\_child} \parallel \text{right\_child})$$
   - If a level has an odd number of nodes, the trailing node is promoted/duplicated.
4. **Audit Path Verification Algorithm**:
   Starting with candidate leaf $L$:
   $$\text{hash}_{j+1} = \begin{cases} 
   \text{SHA256}(\text{hash}_j \parallel \text{sibling}_j) & \text{if direction} = \text{'right'} \\
   \text{SHA256}(\text{sibling}_j \parallel \text{hash}_j) & \text{if direction} = \text{'left'} 
   \end{cases}$$
   Terminates at $\text{hash}_m$. If $\text{hash}_m = \text{merkle\_root}$, the record is mathematically proven to have existed in the sealed window at leaf index $i$.

## Tamper Resistance Validation
Any post-hoc modification—such as an attacker or compromised operator altering an inverter voltage from $1.08\text{ p.u.}$ to $1.01\text{ p.u.}$ to conceal sabotage—alters the leaf SHA-256 digest, which breaks the parent hash, cascading up the tree and causing the calculated root to mismatch the immutable recorded root.
