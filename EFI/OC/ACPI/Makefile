IASL ?= iasl
SRC_DIR := Source
OUT_DIR := .
SOURCES := $(wildcard $(SRC_DIR)/*.dsl)
TARGETS := $(patsubst $(SRC_DIR)/%.dsl,$(OUT_DIR)/%.aml,$(SOURCES))

all: $(TARGETS)

$(OUT_DIR)/%.aml: $(SRC_DIR)/%.dsl
	@echo "[*] Compiling $< -> $@"
	$(IASL) -ve -tc -p $(@:.aml=) $<
	@# Remove ancillary files we don't need at runtime
	@rm -f $(@:.aml=.hex) $(@:.aml=.txt)

clean:
	rm -f $(OUT_DIR)/*.aml $(OUT_DIR)/*.hex $(OUT_DIR)/*.txt
	rm -rf $(SRC_DIR)/*.hex $(SRC_DIR)/*.txt

.PHONY: all clean