/*
  CPU PlugType injection for X86PlatformPlugin
  Based on SSDT-PLUG (Coffee Lake)
*/
DefinitionBlock ("", "SSDT", 2, "OC", "PLUG", 0x00000000)
{
    External (_SB_.PR00, ProcessorObj)    // Some firmwares
    External (_PR_.CPU0, ProcessorObj)    // Common path

    Scope (\_SB)
    {
        Device (PLUG)
        {
            Name (_HID, "ACPI000C")
            Name (_CID, "ACPI000C")
            Name (_UID, 0)
        }
    }

    Scope (\_PR.CPU0)
    {
        Method (_DSM, 4, NotSerialized)
        {
            If (!Arg2) { Return (Buffer (One) { 0x03 }) }
            Return (Package ()
            {
                "plugin-type", One
            })
        }
    }
}