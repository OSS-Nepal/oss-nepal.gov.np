# nepal-locations

Nepal's 7 provinces, 77 districts and 753 local governments, in English and Nepali, from
[nepal-locations](https://github.com/ma-nees/nepal-locations) by Manish Sahani (MIT, see
`LICENSE` here). Copied unchanged from commit `337187425e3f5f43db262ac7197f48a0a845930b`:
`provinces.json`, `districts.json`, `municipalities.json`. Its sources are the Ministry of
Federal Affairs and General Administration (sthaniya.gov.np), the National Statistics Office
and the Postal Services Department.

`tools/build_offices.py` joins it to GovTech Nepal's directory (`data/govtech`):

- Each local government gets its English name from here, its Nepali name as the office
  writes it on its own website, and its number of wards.
- The places the office search and the chat recognise come from both: district names and
  headquarters, and every local government under each spelling.
- One correction is applied there, not to these files: `NP-M7604` in Kanchanpur is listed
  as "Mahakali Municipality", a name Darchula's `NP-M6901` also has; the municipality's
  own website (dodharachandanimun.gov.np) names it Dodhara Chandani.

To refresh: copy the three files from a newer commit, update the commit here and in
`tools/build_offices.py`, then run `python3 build.py`. It reports any local government
it can't match.
