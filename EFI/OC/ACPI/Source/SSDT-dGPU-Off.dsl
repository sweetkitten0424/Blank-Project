/*
  Disable NVIDIA dGPU (GTX 1050/Ti) to save power and avoid issues
  Targets common Dell path: \_SB.PCI0.PEG0.PEGP
  Adjust the device path if your ACPI dump differs.
*/
DefinitionBlock ("", "SSDT", 2, "OC", "DGPUOFF", 0x00000000)
{
    External (\_SB.PCI0.PEG0.PEGP, DeviceObj)
    External (\_SB.PCI0.PEG0.PEGP._OFF, MethodObj)

    Scope (\_SB.PCI0.PEG0.PEGP)
    {
        Method (_INI, 0, NotSerialized)
        {
            // Call device _OFF if present
            If (CondRefOf (\_SB.PCI0.PEG0.PEGP._OFF))
            {
                \_SB.PCI0.PEG0.PEGP._OFF()
            }
        }

        Method (_DSM, 4, NotSerialized)
        {
            If (!Arg2) { Return (Buffer (One) { 0x03 }) }
            Return (Package ()
            {
                "name", Buffer () { "pci-bridge" },
                "IOName", Buffer () { "pci-bridge" },
                "class-code", Buffer (0x04) { 0xFF, 0xFF, 0xFF, 0xFF }
            })
        }
    }
}