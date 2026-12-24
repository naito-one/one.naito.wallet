# Database transitions

A migration must not break the release before it, so a rename or a drop takes two releases: the first stops using the column or table, and a later one removes it. [database.md](../development/database.md#migrations) has the rule. This file lists what a release stopped using and a later release still has to remove.

Add an entry in the change that stops using a column or table. Read the list before cutting a release, and delete an entry in the change that removes what it names.
