# Third-party notices

The [MIT license](LICENSE) of this repository covers its own code. The parts below come from others and keep their own
terms; packages installed from npm keep theirs too.

## Code

| Part                              | Where                                                                     | Source                                                                                                                                                                | Terms                                                                                                                              |
| --------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Damage calculator engine and data | `packages/calc/src/engine`, `packages/calc/src/data`                      | [NCP VGC Damage Calculator](https://github.com/nerd-of-now/NCP-VGC-Damage-Calculator) by Honko, Tapin, Firestorm, Jake White (squirrelboyVGC), nerd-of-now and others | MIT, [license](packages/calc/LICENSE)                                                                                              |
| PASRS calculation logic           | `packages/pasrs/src/lib`                                                  | PASRS (PALKIA Academy Showdown Reporting Spreadsheet) V7.0 by Joshua Bauer (Bauerdad)                                                                                 | a free spreadsheet without a formal license, [credits](packages/pasrs/README.md#credits); not covered by this repository's license |
| Animated backgrounds              | `packages/ui/src/react-bits`                                              | [React Bits](https://github.com/DavidHDev/react-bits) by David Haz                                                                                                    | MIT + Commons Clause, [license](packages/ui/src/react-bits/LICENSE.md)                                                             |
| Dock                              | `packages/ui/src/components/Dock/Dock.tsx`                                | a port of React Bits' Dock                                                                                                                                            | the same                                                                                                                           |
| Some interface components         | the files in `packages/ui/src/components/ui` that say "Port of shadcn/ui" | [shadcn/ui](https://github.com/shadcn-ui/ui)                                                                                                                          | MIT, [license](packages/ui/src/components/ui/LICENSE.md)                                                                           |

React Bits may be used as part of an application, but its components may not be sold, sublicensed or redistributed on
their own, alone, in a bundle or as a port. To use them elsewhere, take them from [reactbits.dev](https://reactbits.dev).

## Icons, fonts and documents

| Part                                             | Where                                                                                              | Source                                                                                  | Terms                                                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Type icons                                       | `packages/ui/src/components/TypeBadge`                                                             | [pokemon-type-icons](https://github.com/partywhale/pokemon-type-icons) by James Watkins | MIT, [license](packages/ui/src/components/TypeBadge/LICENSE)                            |
| IBM Plex Sans                                    | `apps/web/public/team-list/IBMPlexSans-Regular.ttf`                                                | IBM                                                                                     | SIL Open Font License 1.1, [license](apps/web/public/team-list/IBMPlexSans-LICENSE.txt) |
| Focus Sash sprite and the app icons made from it | `apps/web/public/focus-sash-sprite-sv.png`, `apps/web/public/icons`, `apps/web/public/favicon.ico` | artwork from the Pokémon games                                                          | belongs to its owners, not covered by this repository's license                         |
| Team list form                                   | `apps/web/public/team-list/team-list.pdf`                                                          | the form players hand in at official tournaments                                        | belongs to its owners, not covered by this repository's license                         |

## Tools and services

- The launch video in `apps/video` is made with [Remotion](https://www.remotion.dev), which is free for individuals,
  non-profits and companies of up to 3 people; larger ones need a [company license](https://www.remotion.dev/docs/license).
- Sprites and battle data come from [Pokémon Showdown](https://pokemonshowdown.com), team pastes from
  [Pokepaste](https://pokepast.es), tournament results from [Limitless](https://play.limitlesstcg.com) and
  [Pokedata](https://www.pokedata.ovh). They are read while the app runs; small recorded samples serve as test fixtures.

## Pokémon

Focus Sash is an unofficial fan project. It is not affiliated with, endorsed or sponsored by Nintendo, Creatures Inc.,
GAME FREAK inc. or The Pokémon Company. Pokémon and all related names and images are trademarks of their respective
owners, and the license of this repository gives no rights to them.
