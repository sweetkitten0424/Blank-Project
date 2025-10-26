/*
  Disable AWAC timer if present, fallback to RTC
  Based on Dortania SSDT-AWAC
*/
DefinitionBlock ("", "SSDT", 2, "OC", "AWAC", 0x00000000)
{
    External (_SB_.PCI0.LPC0, DeviceObj)
    Scope (_SB.PCI0)
    {
        Device (AWAC)
        {
            Name (_HID, "PNP0B00")
            Name (_STA, Zero)
        }
    }
}