/*
  Disable AWAC timer if present, fallback to legacy RTC
  Based on Dortania SSDT-AWAC. Targets LPC bridge device (LPCB).
*/
DefinitionBlock ("", "SSDT", 2, "OC", "AWAC", 0x00000000)
{
    External (\_SB.PCI0.LPCB, DeviceObj)

    Scope (\_SB.PCI0.LPCB)
    {
        Device (AWAC)
        {
            Name (_HID, "PNP0B00")
            Name (_STA, Zero)
        }
    }
}