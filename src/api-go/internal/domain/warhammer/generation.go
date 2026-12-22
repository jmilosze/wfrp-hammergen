package warhammer

type GenProps struct {
	Name           string
	ClassItems     map[CareerClass]*GenItems     `json:"classItems"`
	RandomTalents  []*GenTableEntry              `json:"randomTalents"`
	SpeciesTalents map[CharacterSpecies][]string `json:"speciesTalents"`
	SpeciesSkills  map[CharacterSpecies][]string `json:"speciesSkills"`
	// SpeciesLanguages are the fluent languages of each species (5e: +30 each).
	SpeciesLanguages map[CharacterSpecies][]string `json:"speciesLanguages,omitempty"`
	// CareerTable is the d100 Random Class and Career Table of each species; an entry's id is a career.
	CareerTable map[CharacterSpecies][]*GenTableEntry `json:"careerTable,omitempty"`
	// StarSigns is the Star Sign Table (Archives of the Empire II, p. 39). Stored in the 4e document only; the 5e
	// generation props serve the same table, as 5e characters may use it with Allow 4e content.
	StarSigns []*GenStarSign `json:"starSigns,omitempty"`
}

// GenPropsName is the name of the generation props document of an edition.
func GenPropsName(e Edition) string {
	if e == Edition5e {
		return "generationProps5e"
	}
	return "generationProps"
}

type IdStringMap map[string]string

type GenItems struct {
	Equipped IdStringMap `json:"equipped"`
	Carried  IdStringMap `json:"carried"`
	Stored   IdStringMap `json:"stored"`
}

// GenTableEntry is a row of a d100 table: rolls from MinRoll up to, not including, MaxRoll give Id.
type GenTableEntry struct {
	Id      string `json:"id"`
	MinRoll int    `json:"minRoll"`
	MaxRoll int    `json:"maxRoll"`
}

// GenStarSign is a row of the d100 Star Sign Table. Its outcomes are rolled on a d10: only the Witchling Star has more
// than one, the others have one for 1 to 10.
type GenStarSign struct {
	Name     string                `json:"name"`
	MinRoll  int                   `json:"minRoll"`
	MaxRoll  int                   `json:"maxRoll"`
	Outcomes []*GenStarSignOutcome `json:"outcomes"`
}

type GenStarSignOutcome struct {
	// Id is what a character stores as its star sign.
	Id string `json:"id"`
	// Name tells the outcomes of one sign apart; empty when the sign has one.
	Name       string     `json:"name"`
	MinRoll    int        `json:"minRoll"`
	MaxRoll    int        `json:"maxRoll"`
	Attributes Attributes `json:"attributes"`
	// Talent is the talent the sign gives a rank of (a group when it needs a specialisation); empty for none.
	Talent string `json:"talent"`
}

// FindStarSign gives the sign and outcome of an outcome id; nil when no sign has it.
func FindStarSign(starSigns []*GenStarSign, id string) (*GenStarSign, *GenStarSignOutcome) {
	for _, sign := range starSigns {
		for _, outcome := range sign.Outcomes {
			if outcome.Id == id {
				return sign, outcome
			}
		}
	}
	return nil, nil
}
