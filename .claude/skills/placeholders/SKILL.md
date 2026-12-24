---
name: placeholders
description: Build or fix the loading placeholder (skeleton) of a list entry, card or other content, and the label a list shows when it has no results, so that nothing shifts when the real content arrives. Use when adding a skeleton, when a skeleton and its entry differ in size, or when an empty state moves the page.
---

# Placeholders

A placeholder stands in for one real entry while it loads, and the page must not move when the entry replaces it. Copy the layout of the entry, then replace each element with a box sized as below. `frontend/app/components/record/Skeleton.vue`, `planned/Skeleton.vue` and `budget/Skeleton.vue` are the references, each next to the `Item.vue` it stands in for.

## Every element matches a normal entry

Read the entry's component and copy its outer structure: the same flex containers, gaps, padding and alignment. Then each element gets a box shaped like what a normal entry shows there, the content most entries have, not the shortest or the longest:

- a line that most entries show, such as a description or one row of badges, gets its box; one that is rare does not
- a width follows the typical text: `w-28` for a short name, `w-20` for an amount, `w-12` for a single word
- a text that wraps on narrow screens wraps in the placeholder too, such as `h-8 xs:h-4` in `planned/Skeleton.vue`
- an icon or avatar takes its exact size and shape, such as `size-10 rounded-full`

Use `USkeleton` for every box.

## A text line is a smaller box with margins

A box filling the whole line height looks heavier than the text it replaces, because text uses little of its line. So a text line gets a box about as tall as the font's letters, with vertical margins that make up the rest of the line height:

| Text        | Line height | Box                                             |
| ----------- | ----------- | ----------------------------------------------- |
| `text-base` | 24px        | `my-1 h-4`                                      |
| `text-sm`   | 20px        | `my-0.75 h-3.5`, or `my-1 h-3` for a muted date |
| `text-xs`   | 16px        | `my-0.5 h-3`                                    |

Box and margins must add up to the line height exactly. Elements that aren't text, such as a progress bar or a badge, take their real height with no margins.

## Inline elements sit on a text line

An inline element inside a block, such as a `UBadge` in an `<li>`, sits on the baseline of a line of the parent's text, and the line adds space below it. The entry is then a pixel or more taller than its parts add up to. The placeholder has to sit the same way: put the box inline in an element with the same font size, and give it the same first child, because an `inline-flex` box sits on its first child's baseline. A `UBadge` with an icon sits on the icon's bottom edge:

```html
<p class="mt-1">
  <span class="bg-muted inline-flex w-20 rounded-md py-1">
    <span class="size-4"></span>
  </span>
</p>
```

## The empty label takes an entry's height

When a list shows a label instead of results, such as "No API keys yet", that label has the height of one entry, so the content below it doesn't move between loading, empty and one result. Give it the entry's exact height and center the text, such as `flex h-22 items-center justify-center` in `frontend/app/pages/share/api.vue`.

## Number of placeholders

In a page that has an action below the placeholders, and the list usually contains few entries, a single placeholder is used, which gets replaced with no shift by one entry, or by the message that says there are no entries.
On a longer list where there is no actions below or we expect multiple entries usually, there can be placeholders filling a normal height screen page (records), or a few (debts, planned payments), such as 2-5.

## Checking

Ask Gandalf to compare a placeholder and an entry in their browser rather than building a reproduction. When they report a difference, ask for the height DevTools shows for both, then find the element that differs. Don't add a fudge margin, which only holds for one font.
