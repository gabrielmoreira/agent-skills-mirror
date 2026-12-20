// Command api is the process entrypoint (SKILL.md §4.1): bootstrap ONLY.
package main

import (
	"log"

	"ref/internal/api"
)

func main() {
	if err := api.Run(); err != nil {
		log.Fatal(err)
	}
}
