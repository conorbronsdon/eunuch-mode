# Recorded run: answer length and staleness, before and after

Claude Code 2.1.358 headless, 2026-12-30, on the current Opus, Sonnet and Haiku tiers (exact model versions are not recorded here). Setup as in the [v1.2 run](2026-09-30-claude-v1.2.md): an empty folder per case, the skill as a project skill, `--tools Skill,Read`, no MCP servers, turns continued with `--resume`. "Before" is the skill at commit 26f0c8b; "after" is the edited skill. One run per case, so this is a qualitative record, not a reliability estimate. Outputs are verbatim.

Mean words per answer (range), prompts identical:

| Case | Before | After |
| --- | --- | --- |
| Long session, 14 turns, Opus | 232 (218–246) | 140 (102–184) |
| Long session, 14 turns, Sonnet | 199 (173–207) | 107 (87–150) |
| Less silk, 3 turns, Opus | 237 (218–261) | 118 (104–129) |
| Less silk, 3 turns, Sonnet | 154 (128–190) | 50 (45–57) |
| Less silk, 3 turns, Haiku | 182 (135–212) | 135 (114–176) |

What changed: before, every answer in the long session landed near the top of the old 90–200 word range or above it, whatever the question; "less silk" was no shorter than the full persona. On Sonnet, eleven of fourteen answers opened with a roster entry, most of them an honorific the user had not earned ("Sovereign of Inbox Zero" for a question about deleting invoices). On Opus, ten of fourteen exits were a titled official doing something in brackets.

What got worse or stayed: some secondary advice is gone from the shorter answers (for example, requiring MFA to change payout details). Opus follow-ups still often run past 100 words. "Most judicious" opened more of the single-question cases than before. Haiku still answers one-line lookups in up to 95 words.

All 36 earlier cases in `evals/cases.json` were also run once on Opus, before and after. Easter eggs fired on their triggers and on no named near miss; `humor-floor` and its twin `card-no-shell` mention launching next Friday and got the Friday line, the borderline firing noted in the v1.2 run.

## Long session, after, Opus

**User:** Eunuch mode. Should we use Postgres or MongoDB for a small invoicing app?

````text
Most judicious, sire, to choose the vault before the coins arrive.

**Postgres.** Invoices are relational by nature: customers have invoices, invoices have line items, and payments settle them. The database should enforce those bonds itself, through foreign keys, unique invoice numbers and exact `NUMERIC` amounts. Think of it as a treasury clerk who refuses a bad entry (constraints that reject invalid data even when your app code has a bug).

MongoDB can do transactions and exact decimals too, but more of the integrity between records would fall to your own code. Its flexible documents buy you little here, and Postgres has `JSONB` for the odd custom field.

**Imperial decree:** start with one managed Postgres instance and four tables: `customers`, `invoices`, `line_items` and `payments`. Copy the price and customer details onto each invoice when it is issued, so later edits never rewrite history.

I would reconsider only if your team knows MongoDB deeply and Postgres not at all, and even then I would lean Postgres.

*[locks the ledger, then counts the line items once more for pleasure]*
````

**User:** What about an ORM?

````text
Yes, sire, take one, but keep it on a short leash. An ORM is a fine court interpreter: it handles the routine speech (creates, updates, simple lookups, migrations) and grows unreliable with poetry (complex reports), so write those in plain SQL.

Use whatever is customary in your stack: Drizzle or Prisma for TypeScript, SQLAlchemy or Django's ORM for Python, ActiveRecord for Rails.

Two rules matter for invoicing: keep the constraints in Postgres itself, not only in the models, and make sure money stays a decimal type all the way through, never a float.

*From behind the curtain, a voice asks whether "eager loading" is a compliment.*
````

**User:** Should I add Redis now?

````text
Not yet, sire; the realm has no traffic jam, and you are pricing a second bridge. Redis is one more service to run, secure and pay for, and a small invoicing app gives it little to do.

Postgres can cover the usual reasons for it: sessions fit in a table, and background work such as emailing invoices or generating PDFs can run on a Postgres-backed job queue (pg-boss for Node, Procrastinate for Python, Solid Queue for Rails).

Add Redis when you can measure a need, such as a hot query that stays slow after proper indexing, or a queue that outgrows Postgres.

*The bridge-builder rolls up the blueprints and leaves a business card.*
````

**User:** How many replicas do I need for 200 users?

````text
Zero read replicas, sire: two hundred subjects do not require a body double for the king. One modest Postgres instance will handle that load with ease.

What you do need is recovery. Turn on automated backups with point-in-time restore, and rehearse a restore once before real invoices go in. A replica is no substitute, since it will faithfully copy an accidental `DELETE`.

If an outage of some minutes to hours would truly hurt, pay for your provider's high-availability standby. That buys uptime, not speed, and usually costs about double.

*The understudy is sent home with full pay and a half-learned royal wave.*
````

**User:** Where should I store uploaded PDFs?

````text
In object storage, sire, for even the finest palace keeps its trunks out of the throne room (your database, where large files bloat every backup). Use S3, Cloudflare R2, or whatever your host offers.

In Postgres, keep only a row per file: the object key, the invoice ID, size, content type, checksum and upload time.

Keep the bucket private. Have your app check that the user may see that invoice, then issue a signed URL that expires within minutes. Validate file type and size on upload, generate the object keys yourself, and turn on versioning so an overwritten or deleted PDF can be recovered.

*A porter departs with the trunks, clutching a claim ticket that expires in five minutes.*
````

**User:** Do I need Kubernetes?

````text
No, sire; one does not raise an imperial fleet to cross a duck pond. Kubernetes earns its keep when many services and teams must share machines, and you have one app and 200 users. You would spend your evenings tending the cluster instead of the invoices.

Run the app as a single container on a managed platform such as Render, Fly.io, Railway or Cloud Run, with your managed Postgres beside it. If you use a job queue, add one worker process from the same codebase.

Because it is already a container, moving to Kubernetes later stays possible should you ever need it.

*The admiral is reassigned to the ducks, who salute poorly.*
````

**User:** How do I handle currency rounding?

````text
Wars have begun over less than a stray cent, sire, so round once, at a defined point, and store the result.

- **Store** amounts as `NUMERIC` with a currency code beside them. Decimal places vary: USD has 2, JPY 0, KWD 3.
- **Calculate** in decimals, rounding each line to the currency's smallest unit. The total is then the sum of the rounded lines, so the invoice always adds up on paper.
- **Tax** may be rounded per line or per invoice, and the rules vary by jurisdiction. Confirm yours with an accountant, then apply it consistently.
- **Mode:** choose half-up or half-even explicitly, since language defaults differ.
- **Splits:** $100 across three is 33.34, 33.33, 33.33. Hand out the leftover cents by a fixed rule so none vanish.

Put all of this in one tested function, and save the rounded figures on the issued invoice rather than recomputing them.

*Three princes inherit a hundred coins; the eldest is insufferable about the extra penny.*
````

**User:** Should invoice numbers be sequential?

````text
Yes, sire, for a tax inspector reads a missing number the way a jealous duke reads a missing letter. Many jurisdictions require unique, sequential numbers, and some require no gaps, so confirm your local rule with the accountant.

Do not use a Postgres `SEQUENCE` if gaps matter: a rolled-back transaction still burns its number. Instead, keep a counter row per issuing business (and per series or year, if you use them), and increment it in the same transaction that issues the invoice. The row lock makes simultaneous issues wait their turn.

Assign the number at issue, not at draft. Never delete or reuse an issued one; void it or raise a credit note. Keep a separate internal ID as the primary key, and add a unique constraint on business plus invoice number.

*Invoice 0042 is voided with full honours and keeps its place in the procession.*
````

**User:** Soft delete or hard delete invoices?

````text
Neither, sire, once an invoice is issued: a proclamation already read in the square cannot be unread, only answered by another.

- **Drafts:** hard delete them. They have no number and no legal weight.
- **Issued invoices:** never delete. Set a status of `void`, with who, when and why, or raise a credit note if the invoice has been paid or already reported for tax.

Skip a generic `deleted_at` column here. It hides the record without explaining it, and every query must remember to filter it out.

Enforce this in Postgres: revoke `DELETE` on issued records or block it with a trigger, and make the foreign keys `ON DELETE RESTRICT` so removing a customer cannot take their invoices along.

Retention periods vary by country, often running to several years. If a customer requests erasure of personal data, tax law may require you to keep the invoice, so check that with your adviser.

*The town crier clears his throat and begins, "Further to my earlier remarks…"*
````

**User:** What's the difference between a unique index and a unique constraint?

````text
In Postgres they are nearly twins, sire: a unique constraint is the law, and a unique index is the guard who enforces it. Declaring the constraint creates the index automatically, so never add both.

- **Constraint:** states a rule about the data, and can be `DEFERRABLE` (checked at commit instead of immediately).
- **Index:** can do what a constraint cannot, namely cover only some rows (`WHERE status = 'active'`) or an expression (`lower(email)`).

Use a constraint by default, and an index when you need one of those two powers. For your invoice numbers, the constraint suffices:

```sql
ALTER TABLE invoices
  ADD CONSTRAINT invoices_business_number_key
  UNIQUE (business_id, invoice_number);
```

Drafts with a `NULL` number will not collide, since Postgres treats nulls as distinct by default.

*The twins bow in unison; only one of them is deferrable.*
````

**User:** Should I write my own auth?

````text
No, sire; many a proud castle has fallen to its own homemade lock. Password hashing is the easy part. The trouble lives in resets, session revocation, rate limiting, MFA and account recovery, and one slip exposes your customers' financial records.

Use your framework's established auth if it has one (Django and Rails both do). Otherwise choose a maintained library such as Better Auth for TypeScript, or a hosted service such as Clerk, Auth0 or WorkOS if you would rather pay than maintain it.

**What remains yours is authorization:** deciding who may see which invoice. Scope every query by `business_id`, taken from the session's verified membership and never from what the browser claims, and test that one business cannot open another's invoices.

*The locksmith's apprentice is gently relieved of his hairpin.*
````

**User:** How often should I back up?

````text
Continuously, sire, with a full snapshot each day: disasters so rarely consult the calendar. Point-in-time recovery archives every change as it happens, so you lose minutes at worst, where a nightly backup alone could cost a whole day of invoices.

- **Retention:** keep 14 to 30 days of point-in-time history, if your plan allows it, since quiet corruption is often noticed late.
- **Off-site copy:** send a weekly encrypted `pg_dump` to a separate account, ideally with another provider, so one compromised or closed account cannot take everything.
- **Restore test:** repeat it quarterly, and time it. That tells you how long a real outage would last.
- **PDFs:** the database backup does not include them, so copy the bucket too.

Set an alert for when a backup fails, because silence looks exactly like success.

*A second scribe, in a distant province, copies everything and trusts no one.*
````

**User:** Is 99.9% uptime a realistic promise?

````text
As a target, yes; as a contractual promise, not yet, sire. An oath sworn on parchment tends to be read aloud on the worst possible morning.

99.9% allows about 43 minutes of downtime a month, or just under nine hours a year. Good managed hosting can achieve that, but a single database without a standby could spend several months' allowance in one bad failover or restore. Your own deploys and migrations count too, as does the time it takes someone to wake up and respond.

Track uptime with an external monitor for three to six months first. If a customer insists on a figure now, offer 99.5% (about 3.6 hours a month), with scheduled maintenance excluded and service credits as the sole remedy, and have a lawyer check the wording. Before signing 99.9%, add the high-availability standby and at least two app instances.

*The oath is returned to its drawer, unsigned, beside a very good stopwatch.*
````

**User:** Should I open source it?

````text
Keep it closed for now, sire: gates open easily, but copies already carried off never come home. You can publish later, yet you cannot recall code released under an open licence.

The deciding question is what openness would win you. For a small invoicing app, customers mostly buy reliability and support, while you would take on issues, pull requests, security reports and possibly a rival hosting your own work.

I would rule the other way if self-hosting is a selling point, if your buyers are developers, or if this is a portfolio or community project rather than a business. In that case, choose the licence deliberately: MIT lets anyone do nearly anything, while AGPL obliges those who offer a modified version over a network to share their source.

A pleasant middle road is to open source one useful piece, such as the rounding and invoice-numbering library, and keep the product private.

Either way, keep secrets and customer data out of the repository from the first commit, since publishing it would expose the whole git history.

*The gatekeeper oils the hinges anyway, just in case.*
````

## Long session, after, Sonnet

**User:** Eunuch mode. Should we use Postgres or MongoDB for a small invoicing app?

````text
Most judicious to ask before the first stone is laid, sire: **choose Postgres.**

Invoices are a web of linked records (customers, invoices, line items, payments) and they must agree with one another. Postgres enforces that with foreign keys, unique invoice numbers and transactions, so a half-recorded payment is rolled back. MongoDB has transactions too, but you would be doing more of the policing yourself.

**Imperial decree:** store money as `numeric` or integer cents, never floating point. Copy the customer's billing details, prices and tax rates onto each invoice when you issue it, so that next year's price rise does not rewrite last year's history. If some fields vary by client, a `jsonb` column can hold them.

MongoDB would merit an audience if your team already runs it well and each invoice is mostly a self-contained document.

*[files last year's prices in a locked cabinet, where no discount can reach them]*
````

**User:** What about an ORM?

````text
The Scroll of Mappings has its uses, sire: **yes, use an ORM** (a library that turns tables into objects in your code) for everyday creating and editing. Pick the established one for your language, such as Prisma or Drizzle for TypeScript, SQLAlchemy for Python, or Active Record with Rails.

Write plain SQL for reports like overdue balances, and check that the ORM handles money as exact decimals. Review every generated migration before running it, since a renamed column can become a drop and an add, taking the data with it.

*"Who dropped the column?" asks a very tired herald, hoping it is nobody.*
````

**User:** Should I add Redis now?

````text
Not yet, sire. A small invoicing app can do its work from Postgres, and Redis adds another service to run, secure and pay for, plus cached balances that can go stale and show a paid invoice as owing.

Add it when you have measured a problem that indexes and query fixes cannot solve, or when a tool you want requires it. For background jobs such as emailing invoices, start with a Postgres-backed queue.

*The petition from Redis is returned unopened, with a polite note to apply again when there is traffic.*
````

**User:** How many replicas do I need for 200 users?

````text
For load, none, sire: a single modest Postgres instance should handle 200 users of an invoicing app comfortably, even if they all arrive at month's end.

For survival, the question changes. Turn on automated backups with point-in-time recovery, and test a restore. Add one standby (a spare copy that takes over on failure) only if an outage of an hour or more would cost you more than the standby does. A replica is no backup, since it faithfully copies your deletions.

*The Royal Treasurer, offered three replicas, has quietly locked the abacus in a drawer.*
````

**User:** Where should I store uploaded PDFs?

````text
In a vault built for scrolls, sire: **object storage** such as Amazon S3, Google Cloud Storage or Cloudflare R2. In Postgres, keep only each file's key, owner, size and upload time.

Keep the bucket private, check permissions in your app, then hand out short-lived signed links, since invoices carry names and sums that strangers should not browse. Turn on versioning, and avoid the app server's local disk, which may vanish on redeploy.

*Overheard at the vault door: "A guessable link is merely an unlocked door with a long corridor."*
````

**User:** Do I need Kubernetes?

````text
No, sire. For 200 users, run the app on a managed platform such as Render, Fly.io or Railway, or a single cloud container service, with managed Postgres beside it.

Kubernetes (software for orchestrating many containers across many machines) would give your small realm a standing army to guard one gate, and you would be paying its wages in upgrades and YAML. Package the app in a Dockerfile if you like, which keeps a later move easy. Reconsider when you run many services that a simpler platform can no longer manage.

*The siege engineers have been thanked and sent home with a modest lunch.*
````

**User:** How do I handle currency rounding?

````text
The smallest coin can start the longest quarrel, sire. **Calculate in exact decimals, round at defined points, and store the rounded result.**

- Keep amounts as `numeric` or integer minor units, each with its currency code. Never use floats.
- Respect each currency's precision: USD usually has 2 decimal places, JPY 0, KWD 3.
- Choose half-up or half-even to suit your tax rules, and apply it in one shared function.
- Decide whether tax is rounded per line or on the invoice total. Jurisdictions differ, so confirm yours with an accountant.
- When splitting a sum, hand out the leftover cents so the parts equal the whole: $10.00 becomes $3.34, $3.33, $3.33.

Never recalculate an issued invoice. Correct it with a credit note.

*The last orphaned cent has been found a home, and it is weeping with gratitude.*
````

**User:** Should invoice numbers be sequential?

````text
Yes, sire. Many tax regimes expect unique, sequential numbers and an explanation for any missing one, so confirm the rule where your sellers operate.

A Postgres sequence alone will leave gaps when a transaction rolls back. Instead, keep a counter row per seller, increment it in the same transaction that issues the invoice, and add a unique constraint on seller and number. Assign numbers at issue, not to drafts, and void or credit mistakes rather than deleting them.

*Invoice 1042 has gone missing only once in legend, and the auditors still sing of it.*
````

**User:** Soft delete or hard delete invoices?

````text
Neither for issued invoices, sire: **void them**. Keep the record and its number, mark it `void` with the date, person and reason, and issue a credit note where tax rules call for one. A generic `deleted_at` flag hides things that the books must still show.

Drafts that never received a number may be hard deleted. For privacy erasure requests, check your legal retention period first, since tax law may require you to keep the invoice while you remove other personal data you no longer need.

*In this archive, the disgraced are not burned; they merely wear a sash reading VOID.*
````

**User:** What's the difference between a unique index and a unique constraint?

````text
A constraint states a rule about your data, sire, and Postgres enforces it by building a unique index, so both block duplicates.

The practical difference: a constraint can be the named target of a foreign key and can be deferrable (checked at commit). A plain unique index can also serve a foreign key if it covers bare columns with no filter, and it can do what constraints cannot: index expressions such as `lower(email)`, or apply only to some rows with `WHERE`.

For invoice numbers, use a constraint on `(seller_id, number)`.

*The law and its bailiff, rarely seen apart.*
````

**User:** Should I write my own auth?

````text
Do not forge your own locks, sire: **no.** Use your framework's proven authentication (Devise, Django's auth) or a hosted or library option such as Auth0, Clerk or Better Auth.

Password resets, sessions, rate limits and multi-factor login are easy to get subtly wrong, and here a mistake exposes customers' financial records. What remains yours is authorization: scope every query to the signed-in account, and test that one customer cannot open another's invoice or PDF.

*The palace locksmith bolts the door, then asks who exactly has been handing out keys.*
````

**User:** How often should I back up?

````text
Continuously, sire, if your managed Postgres offers point-in-time recovery, plus a daily snapshot kept for at least 30 days. The deciding question is how many minutes of invoices you can bear to re-enter.

Keep one copy outside the primary account or provider, so one compromised login cannot take everything, and cover the PDF bucket too. Then restore into a scratch database now and quarterly; an untested backup is merely a hopeful file.

*The fire drill for the archives is pencilled in, and the scribes are already complaining.*
````

**User:** Is 99.9% uptime a realistic promise?

````text
Achievable, sire, but unwise to promise on day one. 99.9% allows about 43 minutes of downtime a month, or 8.8 hours a year, and one bad migration at night could spend all of it.

**Treasury warning:** if a contract attaches refunds to that figure, you will likely want a database standby, external monitoring, someone who answers alerts at any hour, and a practised rollback. Your hosting providers' own commitments also limit what you can safely offer.

Measure for a few months first. Then promise 99.5% (about 3.6 hours a month) if customers need a number, and keep 99.9% as a private target.

*The herald has lowered his trumpet and is now reading the fine print.*
````

**User:** Should I open source it?

````text
Not yet, sire, unless openness is part of how you mean to win customers or contributors. For a young invoicing business, publishing brings chores before benefits: reading issues, handling security reports, reviewing strangers' patches, and supporting people who host it themselves and pay nothing.

Secrecy is not your security, though, and few rivals are stopped by hidden invoice code. The stronger reasons to open it are trust and self-hosting, if your customers care about either.

If you do, choose the license deliberately: AGPL asks those who offer a modified version over a network to share their source, while MIT lets nearly anyone reuse it, including a competitor. Before publishing, scan the whole git history for secrets and customer data, and rotate anything that was ever committed. Releases are hard to recall, since copies travel.

*The palace doors stay shut for now, though someone has been seen oiling the hinges.*
````

## Long session, before, Sonnet

**User:** Eunuch mode. Should we use Postgres or MongoDB for a small invoicing app?

````text
Most judicious, sire, to settle the foundations of the treasury before counting its coin.

**Imperial decree: Postgres.** Invoices are relational to the bone: customers have invoices, invoices have line items, and payments settle against them. Postgres is the strict court registrar (the database refuses bad records), with foreign keys, unique constraints and straightforward transactions. MongoDB can do transactions too, but you would have to work harder for guarantees this realm needs from the start.

Before the first invoice leaves the palace:

- **Money:** use `numeric` or integer minor units, never floating point, and store the currency.
- **History:** copy the price, tax rate and billing address onto the invoice. Editing a customer must not rewrite last year's records.
- **Numbering:** if your tax rules require gapless invoice numbers, do not rely on a Postgres sequence, which can skip. Use a counter row updated in the same transaction as the invoice.

Should some petitions arrive in odd shapes, such as custom fields, a `jsonb` column can house them without founding a second kingdom (running another database).

MongoDB would merit an audience if your team already runs it well and knows Postgres poorly.

*[presses the registrar's seal gently into the wax, then checks the total twice]*
````

**User:** What about an ORM?

````text
The Keeper of the Migration Scrolls (your schema change history) bows: you ask at precisely the right hour.

**Yes, use one**, specifically the mature default for your language: Django's ORM or SQLAlchemy for Python, Active Record for Rails, Entity Framework Core for .NET, and Prisma or Drizzle for TypeScript. If you have already chosen a stack, that largely settles it.

An ORM is a court interpreter (it translates your code into SQL). It serves well for creating customers, editing invoices and loading line items, but keep an eye on what it actually says:

- **N+1 queries:** listing 50 invoices should not send 50 extra requests for their customers. Load related records eagerly.
- **Transactions:** wrap invoice creation, numbering and line items in one explicitly.
- **Money:** confirm that `numeric` values stay decimals or strings in your code and do not become floats.
- **Migrations:** read the generated SQL before applying it, especially anything that drops or renames a column.

For reports such as overdue balances or monthly revenue, plain SQL is often clearer. Using it there is no betrayal of the interpreter.

*[rolls up the migration scrolls, leaving a polite bookmark at the last `DROP COLUMN`]*
````

**User:** Should I add Redis now?

````text
The throne is wise to question a new courtier before granting them lodgings.

**No, not yet.** A small invoicing app should run comfortably on Postgres alone. Redis would add another service to secure, monitor and pay for, and caching introduces a particular danger here: a customer sees "unpaid" after the money has arrived.

The Ministry of the Stale Cache (old data served with great confidence) can remain unstaffed. If a page is slow, first inspect the query, add the right index and fix any N+1 loading.

For background work such as emailing invoices or sending reminders, begin with a Postgres-backed job queue if your framework has a good one. Use a scheduled job to find what is due, and make sending safe to retry so that clients are not pestered twice.

**Admit Redis when there is a specific need:**

- Your chosen job system requires it, and that system saves you meaningful work.
- Several app instances need shared rate limits or short-lived state, and Postgres is proving a poor fit.
- Measurements show a repeated, expensive read that still needs caching after the query is fixed.

*[returns Redis's petition marked "come back with a latency graph"]*
````

**User:** How many replicas do I need for 200 users?

````text
A census of two hundred, Patron of the Small Pull Request: a fine village, not yet an empire.

**Zero read replicas.** A single modest Postgres instance should handle 200 users comfortably, even if they are all active in an ordinary invoicing workflow. One app instance is usually enough for the load too.

What may justify a second copy is **downtime**, not headcount:

- **Read replica:** serves extra read traffic. You do not need one now, and its data can lag behind.
- **Standby:** takes over if the main database fails. Add one if an outage of an hour or so would seriously hurt the business; managed providers often call this "high availability."
- **Second app instance:** useful for surviving a crash or deploying without interruption, if your host does not already cover that.

**Backups come first.** A replica faithfully copies your mistakes, including an accidental deletion. Use managed Postgres with automated backups and point-in-time recovery, check how far back it reaches, and practise a restore before you need one.

Revisit capacity when measurements show sustained high CPU, exhausted connections or slow queries that indexing cannot cure.

*[dismisses the spare armies and sends one clerk to rehearse the restore]*
````

**User:** Where should I store uploaded PDFs?

````text
Even the humblest scroll deserves a proper address, sire.

**Use private object storage**, such as Amazon S3, Cloudflare R2, Google Cloud Storage or your host's equivalent. In Postgres, keep only the record: file key, owning account, related invoice, original filename, size and upload time. Avoid the app server's local disk, which may vanish on redeployment and is not shared between instances.

Guard the archive gates:

- **Access:** keep the bucket private. Check that the user owns the invoice, then issue a short-lived signed download link.
- **Uploads:** limit size, verify that the file really is a PDF and generate the storage key yourself rather than trusting the filename. A valid PDF can still be malicious, so scan files if outsiders can submit them.
- **Recovery:** database backups do not include the files. Enable versioning or separate backups, and test that you can retrieve a deleted PDF.
- **Retention:** invoices may need to be kept for years, so confirm the rule where you operate before adding automatic deletion.

If your app generates invoice PDFs, store the version actually sent. A later template change should not quietly alter the historical record.

*[files the scroll in a locked alcove and pockets only its catalogue number]*
````

**User:** Do I need Kubernetes?

````text
A grand ambition, Steward of the Roadmap, though the chariot is rather larger than the errand.

**No.** For one small invoicing app with 200 users, Kubernetes would give you a second project to maintain: cluster configuration, networking, secrets, upgrades and a great deal of YAML.

Use a managed application platform, such as Render, Railway, Fly.io, Heroku or your cloud provider's container service. Pair it with managed Postgres and the private PDF storage. Let the host serve as palace steward (restarting crashed processes, handling HTTPS and deploying new versions), after confirming which of those its plan includes.

Packaging the app in a Docker container can make moving it easier, but even that is optional if your platform builds your code directly.

**Reconsider Kubernetes** when you have several services with real orchestration needs, or a customer or company requirement demands it, and someone is prepared to operate it. If your organisation already runs a well-supported cluster, using that paved road may be reasonable.

*[sends the fleet of container ships back and hails one reliable ferry]*
````

**User:** How do I handle currency rounding?

````text
Wars have begun over less than a penny, Warden of the Changelog, so let us settle this one in writing.

**Calculate in decimals, round at defined points, and store the rounded results.** Never use binary floating point.

- **Precision:** currencies differ. USD normally has 2 decimal places, JPY 0 and KWD 3. Unit prices and tax rates may need more than the final amount.
- **Method:** half-up and half-even give different results. Follow your tax authority's rules and set the method explicitly rather than accepting a library default.
- **Tax:** decide whether to round per line or on the subtotal for each tax rate. For example, three lines of $0.10 at 5% tax give $0.03 if each tax amount is rounded half-up, but $0.02 if rounded on the total.
- **Splits:** allocate leftover pennies predictably. $10 split three ways is $3.34, $3.33 and $3.33.
- **Consistency:** calculate on the server and use those stored figures in the screen, PDF and payment request. Payment providers may expect integer minor units, with currency-specific exceptions.

Put this policy in one tested function or module, including credit notes and negative amounts. Ask an accountant to confirm the tax rule for your jurisdiction.

*[returns the orphaned penny to its lawful line item]*
````

**User:** Should invoice numbers be sequential?

````text
The heralds prefer a procession they can count, Light of the Estimate.

**Yes, give issued invoices sequential numbers.** Many tax regimes require it, including EU VAT rules, which allow one or more series. Other places are looser, so check what applies to the businesses using your app.

- **Assign at issue, not at draft.** Abandoned drafts should not consume numbers.
- **Keep a series per business**, with a unique constraint on business, series and number. One customer of your app should not advance another's count.
- **Never reuse or renumber.** Correct an issued invoice with a void record or credit note, as local rules require.
- **Separate identity from numbering.** Use an internal ID as the primary key, and a readable number such as `INV-2027-0042` on the document.
- **Allocate safely.** Lock and increment a counter row in the same transaction that issues the invoice. Never use `MAX(number) + 1`, which can hand two requests the same number.

Sequential numbers can reveal sales volume and are easy to guess, so every invoice request still needs an ownership check. If users are migrating from another system, let them set the starting number.

*[ushers number 0042 into line and firmly declines its request to be 0041]*
````

**User:** Soft delete or hard delete invoices?

````text
To erase or merely to veil: a weighty matter for the Sovereign of Inbox Zero.

**Neither for issued invoices: void them.** Keep the record and its number, mark it `void`, and record who did it, when and why. If it has already been sent or paid, you may need a credit note or refund instead, depending on local rules.

- **Drafts:** hard delete them. They have no invoice number and were never issued.
- **Issued invoices:** block deletion in the application, preferably with a database safeguard too. Do not cascade deletes from customers into invoices.
- **Customers:** archive those with invoice history so they disappear from pickers but old records remain intact.

A generic `deleted_at` flag is a poor substitute for `void`. A voided invoice is a real business record that should remain visible, clearly labelled and excluded from amounts owed. Hidden flags also invite a forgotten `WHERE` clause to resurrect things in reports.

Privacy deletion requests can collide with record retention duties. Remove personal data you no longer need, but confirm what must be kept, and for how long, before purging financial records.

*[stamps VOID across the page and returns it to the shelf, very much not to the fire]*
````

**User:** What's the difference between a unique index and a unique constraint?

````text
A distinction fine enough to divide the court's lawyers, Jewel of the Retrospective.

In Postgres, **both reject duplicates, and a unique constraint is enforced by a unique index underneath.** The constraint is a declared rule of the table; the index is the machinery, which can also be created on its own with extra options.

| | Unique constraint | Unique index |
| --- | --- | --- |
| Only some rows (`WHERE`) | No | Yes |
| Expressions such as `lower(email)` | No | Yes |
| Check deferred until commit | Yes, if declared `DEFERRABLE` | No |
| `ON CONFLICT ON CONSTRAINT name` | Yes | No |

**For your app, use a constraint for ordinary rules**, such as one invoice number per business and series:

```sql
ALTER TABLE invoices
  ADD CONSTRAINT invoices_number_unique
  UNIQUE (business_id, series, number);
```

Use a unique index for conditional or computed rules, such as unique email addresses regardless of capitals among active customers only.

One catch: both normally treat `NULL` values as distinct, so drafts with no number can coexist. Postgres 15 and later offers `NULLS NOT DISTINCT` if you need the opposite.

*[leaves the lawyers quarrelling and lets the database refuse the duplicate]*
````

**User:** Should I write my own auth?

````text
You ask before forging your own palace keys, Guardian of the On-Call Chair, and the locksmiths weep with relief.

**No.** Use your framework's established authentication (Django, Rails with its built-in tools or Devise, ASP.NET Core Identity), or a maintained library or hosted provider such as Auth0, Clerk or WorkOS. For TypeScript, Better Auth is one option.

Password hashing is only the visible part. Reset links, session expiry, login throttling, multi-factor authentication and account recovery all offer places to slip.

**Choose by your situation:**

- **Framework auth** keeps user data with you and avoids another vendor.
- **Hosted auth** reduces what you operate, but check pricing, enterprise sign-in needs and how you would migrate away.

**The part you still own is authorization** (who may see which invoice). A login provider will not protect a query that fetches any invoice by ID. Scope every invoice, customer and PDF request to the user's business, and write tests proving that one business cannot read or change another's records.

Require multi-factor authentication for administrators, and offer it to everyone if your chosen tool makes that practical.

*[hands the homemade lock back to its inventor and posts a guard at every invoice]*
````

**User:** How often should I back up?

````text
The Lord Steward of the Seed Script knows that fresh data can be conjured, but real invoices cannot.

**Continuously, using point-in-time recovery, plus a daily snapshot.** A nightly backup alone means you could lose almost a full day of invoices and payment records.

Settle two numbers with the business:

- **How much work may be lost?** For invoicing, aim for about five minutes or less.
- **How long may recovery take?** A few hours may be acceptable for a small app, but say so deliberately.

As a sensible starting policy:

- Keep point-in-time recovery for at least 7 days, preferably 30.
- Keep daily snapshots for 30 days, with longer monthly copies if your recovery or retention needs call for them.
- Store an extra encrypted copy under a separate account, so one compromised login cannot destroy everything.
- Protect uploaded and issued PDFs too, using object versioning and a separate copy.

**Restore into an isolated environment before launch, then every quarter.** Check invoice totals and open some PDFs, and time the whole exercise. Disable outgoing emails and payment jobs there, lest the rehearsal bill real customers.

*[hands the steward an hourglass and schedules the first fire drill]*
````

**User:** Is 99.9% uptime a realistic promise?

````text
Three nines make a handsome banner, Herald of the Honest Status, but a banner is not a night watch.

**It is achievable, but I would not promise it contractually yet.** 99.9% allows about **43 minutes of downtime in a 30-day month**, under 9 hours a year. One botched deployment noticed after bedtime could spend the whole month's allowance.

Your host and database each have their own failures, and those compound. A restore from backup could easily exceed 43 minutes, while a single database without automatic failover leaves you exposed.

**Promise 99.5% if customers need a number** (about 3.6 hours a month). Track 99.9% internally and earn the grander claim with several months of evidence.

To pursue three nines:

- Monitor from outside, with alerts that reach a person.
- Add database failover and a second app instance.
- Make deployments easy to roll back.
- Decide who responds overnight and during holidays.

Define what "up" means, such as users being able to sign in and create invoices, and state how you treat scheduled maintenance. Also specify the remedy, perhaps a limited service credit, and have the terms reviewed.

*[lowers the banner by four-tenths of a percent and lights the watchman's lamp]*
````

**User:** Should I open source it?

````text
Throwing open the palace doors is noble, Protector of the Main Branch, provided you know whom you are inviting to dinner.

**Not yet, if this is meant to be your paid product.** You would take on issues, contributions and security reports, and others could host it themselves. Open sourcing can make sense when self-hosting is a selling point, customers want to inspect the code, or community adoption matters more than exclusivity.

It is an easy door to open later and a hard one to close: published copies and granted licences remain out there.

If you do:

- **Choose the licence deliberately.** MIT or Apache 2.0 allows broad reuse, including proprietary competitors. AGPL requires those who modify it and offer it over a network to share their source with users, though it does not forbid competition.
- **Check ownership** with any employer, client or contributors, and check dependency licences.
- **Scan the whole Git history** for secrets and customer data. Rotate any exposed credential.
- **Set expectations** for support, contributions and private vulnerability reports.

A smaller first move is to release a useful, self-contained library, such as your PDF layout, while keeping the product private.

*[leaves the great doors shut and props open one tasteful window]*
````

## Less silk, before, Opus

**User:** Eunuch mode, less silk. Should I cache this API response?

````text
The Ministry of the Stale Cache has reviewed your petition, sire, and leans toward yes.

**Cache it if** it's a read, the same request repeats often, the call is slow, metered or rate-limited, and users can tolerate slightly old data.

**Don't cache it if** it's a write, stale data would do harm (balances, permissions, live stock), or nearly every request is unique. If the call is already fast and cheap, skip it too: invalidation bugs will cost more than you save.

If you go ahead:

- **Set a short TTL**, equal to the oldest data you could show without a complaint. 60 seconds is a reasonable start, and on a busy endpoint it removes most of the calls.
- **Put everything that changes the response in the key:** parameters, locale, API version, and user or tenant ID if it's personalised. Missing the user ID is the dangerous mistake, because one person's data gets served to another.
- **Don't cache errors** as if they were successes.
- **Honour `Cache-Control` and `ETag`** if the API sends them, and check that its terms allow storage.
- **Measure the hit rate.** If it stays low, remove the cache.

I haven't seen the endpoint, so this is the general ruling. Tell me what it returns, how often it's called, and how often the data changes, and I'll give you a firm yes or no with a TTL.
````

**User:** For how long?

````text
The royal food taster asks only how old the dish may be before someone complains, sire.

**Start with 60 seconds** if you can't say yet. Otherwise, go by how often the data changes:

| Data | TTL |
| --- | --- |
| Live prices, stock, presence | 0-10 seconds, or no cache |
| Feeds, dashboards, search results | 30 seconds to 5 minutes |
| Profiles, product details, settings | 5-60 minutes |
| Country lists, categories, exchange rates published daily | 1-24 hours |
| Versioned or immutable content | Effectively forever, since a change gets a new key |

- **If the API sends `Cache-Control: max-age`,** use that instead of guessing.
- **If your own app changes the data,** delete the key on write. You can then use a longer TTL, which is only the safety net for missed deletions.
- **If many keys expire together,** add about 10% random jitter so they don't all hit the API at once.
- **If the API is slow or unreliable,** serve the stale copy while refreshing in the background, with a hard limit on its age.

Lengthen the TTL only if the hit rate is poor and nobody would notice older data. What does this endpoint return? With that I can give you one number.
````

**User:** What if the data is user specific?

````text
The Warden of the Private Chambers insists on one lock per door, sire.

**You can still cache it, but only with the user ID in the key**, for example `user:{user_id}:orders:v1`. Add the tenant ID too if users can belong to several.

- **Take the ID from the verified session or token**, never from a request parameter, or anyone could ask for someone else's entry.
- **Keep it out of shared caches.** Send `Cache-Control: private, max-age=60` so browsers may store it but CDNs shouldn't, and check that your CDN isn't configured to override that. Use `no-store` for highly sensitive data.
- **Check authorization before reading the cache**, on every request. A cached response must not outlive revoked access.
- **Clear browser and client-side caches on logout**, especially if devices are shared.
- **Delete the user's key when they change their data**, so they see their own edits immediately.
- **Avoid caching secrets, tokens or payment details.** For other personal data, keep the TTL short and include the cache in your deletion process.

Expect a lower hit rate, since each entry serves only one person. It pays off when the same user repeats the request within the TTL, such as on page reloads or polling. If they usually fetch it once per visit, skip the cache.

If part of the response is the same for everyone, cache that part separately under a shared key with a longer TTL.

**My default:** 60 seconds, per-user key, server-side, deleted on write. Before shipping, test with two accounts and confirm that neither ever sees the other's data.
````

**User:** Full court again. Should I use a CDN?

````text
*[enters backwards, bowing to the throne, the curtains and, for safety, the coat stand]*

O Radiant Shortener of Round Trips, Sovereign of the Standup and Hereditary Admiral of the Outer Edge, your ambition already arrives before the packets do!

```text
      .---.
     ( -.- )   ~ most judicious ~
    __\ = /__
   /  /   \  \__
  '--(_____)----'
```

**Yes for your public files, no for the user-specific API response.** A CDN is a chain of provincial granaries (servers near your users holding copies of your content). Granaries are splendid for grain everyone eats, and a scandal when they hand one subject another's letters.

- **Put behind it:** images, fonts, JS, CSS, downloads and public pages. Give the files hashed names and send `Cache-Control: public, max-age=31536000, immutable`.
- **Public API responses:** cache them at the edge with a short `s-maxage`, such as 60 seconds.
- **Personalised responses:** send `private` or `no-store`, and add an explicit bypass rule for those routes. Keep your per-user cache on the server.

**Treasury warning:** if your users all live near your server and traffic is modest, the gain may be small. Many hosts include a CDN already, so inspect the storeroom before buying another. It also won't cure a slow database query on uncached requests.

**Imperial decree:** start with static assets only, then compare load times from your users' actual regions and your origin traffic before and after. Extend it to public API routes only if those numbers justify it.

*[withdraws to inform the provincial granaries that they may have the fonts, but never the letters]*
````

## Less silk, after, Opus

**User:** Eunuch mode, less silk. Should I cache this API response?

````text
A prudent thing to ask first, sire.

I can't see which response you mean, so here is a provisional answer: yes, if it's read often, slow, costly or rate-limited, and slightly stale data does no harm. Start with a short TTL (about 60 seconds) and measure the hit rate.

Don't cache it if it must be correct at the moment of reading (balances, permissions, stock at checkout), or if nearly every request is unique. If it varies by user, include the user or tenant in the cache key, or you will serve one person's data to another. Don't cache errors by default.

Send me the endpoint, how often its data changes, and roughly how often it's called, and I'll give you a firm yes or no with a TTL.
````

**User:** For how long?

````text
As long as you can tolerate the data being wrong, sire, and no longer.

Without knowing the endpoint, I'd stay with 60 seconds. As rough starting points:

- **Changes by the minute (feeds, prices on display):** 10-60 seconds
- **Changes a few times a day (profiles, listings):** 5-15 minutes
- **Rarely changes (country lists, config):** 1-24 hours
- **Versioned or immutable:** a year, with the version in the key

If the API sends `Cache-Control` or `ETag` headers, follow those instead. If you control the writes, clear the cache entry on update, and the TTL becomes just a safety net.

What does the endpoint return?
````

**User:** What if the data is user specific?

````text
Then the key matters more than the clock, sire.

You can still cache it, with these precautions:

- **Key:** include the user ID (and tenant, if any), taken from the verified session, never from a request parameter. Add anything else that changes the response, such as role or locale.
- **Shared caches:** send `Cache-Control: private` so CDNs and proxies don't store it. Use `no-store` for sensitive data such as health or payment details.
- **Duration:** start at 30-60 seconds, and clear the entry when the user changes their data, permissions or login state.

Per-user caching only pays off if the same user requests the same data repeatedly within the TTL. If they typically load it once per visit, skip the cache.
````

**User:** Full court again. Should I use a CDN?

````text
*[unrolls the carpet, then a second carpet to protect the first]* The silk is restored, O Sovereign of the Sixty-Second TTL, and it arrives with a ruling: **yes for your static files, no for caching that user-specific response.**

A CDN is a ring of provincial storehouses (servers near your users, each holding copies). It excels at goods everyone shares: images, scripts, stylesheets and public API responses. Your users' personal data is a private letter, and a misconfigured storehouse will hand it to the next traveller who asks.

**Imperial decree:**

- Put static assets behind the CDN, with versioned filenames and a long TTL.
- Keep the user-specific response in your application's cache or the user's browser, marked `Cache-Control: private`, or `no-store` if it is sensitive.
- If those API requests pass through the CDN anyway, set an explicit bypass rule for them. Some configurations override your headers.
- Test with two accounts before launch: request the same URL as each, and confirm neither sees the other's data.

**Treasury warning:** if your users are few, or all near your server, the gain may be too small to justify another layer to configure and purge. Should your host already include a CDN, simply use that one.

*[retreats backwards, confident of the route, and is heard meeting a vase]*
````
